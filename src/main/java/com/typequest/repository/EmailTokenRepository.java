package com.typequest.repository;

import com.typequest.model.EmailToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EmailTokenRepository extends JpaRepository<EmailToken, Long> {

    @Query(value = "SELECT * FROM email_tokens WHERE token_hash = :tokenHash FOR UPDATE", nativeQuery = true)
    Optional<EmailToken> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    List<EmailToken> findAllByUser_IdAndPurposeAndUsedFalse(Long userId, String purpose);

    void deleteAllByUser_Id(Long userId);
}
