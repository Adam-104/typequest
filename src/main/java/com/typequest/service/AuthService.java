package com.typequest.service;

import com.typequest.dto.RegisterRequest;
import com.typequest.exception.UsernameAlreadyExistsException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import com.typequest.exception.InvalidCredentialsException;
import com.typequest.model.Role;
import com.typequest.model.User;
import com.typequest.repository.UserRepository;
import com.typequest.dto.AuthResponse;
import com.typequest.dto.LoginRequest;
import com.typequest.service.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Optional;

@Service
public class AuthService {

    static final String REGISTERED_MESSAGE =
            "Account registered successfully! Check your email to confirm your address.";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    // Optional so AuthService can still be built by hand in unit tests.
    @Autowired(required = false)
    private EmailVerificationService emailVerificationService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder, JwtService jwtService, RefreshTokenService refreshTokenService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    // Not @Transactional on purpose: a sign-up that loses the race on the
    // unique email key would otherwise leave the transaction rollback-only.
    // Each repository call is its own transaction.
    public String register(RegisterRequest request) {

        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        String username = request.getUsername().trim();

        PasswordPolicy.requireValid(request.getPassword());

        // Hash first, even if the address turns out to be taken, so a
        // sign-up for a known address takes as long as a new one.
        String passwordHash = passwordEncoder.encode(request.getPassword());

        // The answer must not reveal whether an email address is registered:
        // for a known address we answer exactly as for a new one, and tell
        // the real owner by email instead.
        Optional<User> existing = userRepository.findByEmail(email);

        if (existing.isPresent()) {
            notifyOwner(existing.get());

            return REGISTERED_MESSAGE;
        }

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new UsernameAlreadyExistsException(
                    "This username is already taken."
            );
        }

        User user = new User();

        user.setUsername(username);
        user.setEmail(email);

        // Store the BCrypt hash, never the original password.
        user.setPassword(passwordHash);

        // Set the every user as user default
        user.setRole(Role.ROLE_USER);

        try {
            userRepository.save(user);
        } catch (DataIntegrityViolationException exception) {
            // Two sign-ups raced past the checks above; the database
            // constraints are the last line of defence.
            String detail = String.valueOf(exception.getMostSpecificCause().getMessage())
                    .toLowerCase(Locale.ROOT);

            if (detail.contains("uk_users_username")) {
                throw new UsernameAlreadyExistsException(
                        "This username is already taken."
                );
            }

            // Lost the race on the email: same neutral answer as above.
            userRepository.findByEmail(email).ifPresent(this::notifyOwner);

            return REGISTERED_MESSAGE;
        }

        if (emailVerificationService != null) {
            emailVerificationService.sendVerification(user);
        }

        return REGISTERED_MESSAGE;
    }

    private void notifyOwner(User owner) {
        if (emailVerificationService != null) {
            emailVerificationService.sendAlreadyRegisteredNotice(owner);
        }
    }

    @Transactional(noRollbackFor = InvalidCredentialsException.class)
    public AuthResponse login(LoginRequest request) {

        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmailForUpdate(email)
                .orElseThrow(() -> new InvalidCredentialsException(
                        "Invalid email or password."
                ));

        LocalDateTime now = LocalDateTime.now();

        // Reject login while the account is temporarily locked.
        if (user.getLockedUntil() != null) {

            if (now.isBefore(user.getLockedUntil())) {
                throw new InvalidCredentialsException(
                        "Invalid email or password."
                );
            }

            // The lock has expired. Reset the previous failure counter.
            user.setLockedUntil(null);
            user.setFailedLoginAttempts(0);
            userRepository.save(user);
        }

        // Check the supplied password.
        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword())) {

            int failedAttempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(failedAttempts);

            // Lock the account after five consecutive failed attempts.
            if (failedAttempts >= 5) {
                user.setLockedUntil(now.plusMinutes(15));
                user.setFailedLoginAttempts(0);
            }

            userRepository.save(user);

            throw new InvalidCredentialsException(
                    "Invalid email or password."
            );
        }

        // Correct password, but an admin has switched the account off.
        if (user.isDisabled()) {
            throw new InvalidCredentialsException(
                    "This account has been disabled. Please contact support."
            );
        }

        // Successful login clears the failure counter.
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        String token = jwtService.generateToken(
                user.getId(),
                user.getEmail(),
                user.getRole()
        );

        String refreshToken = refreshTokenService.createRefreshToken(user);

        AuthResponse response = new AuthResponse(
                "Login successful!",
                token,
                user.getId(),
                user.getUsername(),
                user.getEmail()
        );

        response.setRefreshToken(refreshToken);

        return response;
    }
}