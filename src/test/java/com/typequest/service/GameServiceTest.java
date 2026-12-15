package com.typequest.service;

import com.typequest.dto.GameResultRequest;
import com.typequest.dto.GameResultResponse;
import com.typequest.model.GameResult;
import com.typequest.model.GameType;
import com.typequest.model.User;
import com.typequest.repository.GameRepository;
import com.typequest.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class GameServiceTest {

    private GameRepository gameRepository;
    private UserRepository userRepository;
    private AchievementService achievementService;
    private GameService service;
    private User user;

    @BeforeEach
    void setUp() {
        gameRepository = mock(GameRepository.class);
        userRepository = mock(UserRepository.class);
        achievementService = mock(AchievementService.class);
        service = new GameService(
                gameRepository, userRepository, new XpService(), achievementService);

        user = new User();
        user.setTotalXp(0);
        user.setLevel(1);

        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(achievementService.checkAchievements(
                any(User.class), anyDouble(), anyDouble(), anyLong()))
                .thenReturn(List.of());
    }

    /** 250 correct characters in 60 s is exactly 50 WPM at 100% accuracy. */
    private GameResultRequest validRequest() {
        GameResultRequest request = new GameResultRequest();
        request.setWpm(50);
        request.setAccuracy(100.0);
        request.setCorrectCharacters(250);
        request.setIncorrectCharacters(0);
        request.setDurationSeconds(60);
        request.setGameType(GameType.TYPING_SPEED_CHALLENGE);
        request.setDifficulty("BEGINNER");
        return request;
    }

    @Test
    void awardsXpWhenUnderTheDailyCap() {
        when(gameRepository.countByUser_IdAndPlayedAtAfter(
                any(Long.class), any(LocalDateTime.class))).thenReturn(5L);

        GameResultResponse response = service.calculateResult(validRequest(), 1L);

        // 50 base + 20 accuracy + 10 speed
        assertEquals(80, user.getTotalXp());
        assertEquals(80, response.getEarnedXp());
        verify(gameRepository).save(any(GameResult.class));
    }

    @Test
    void stillSavesTheGameButAwardsNoXpOverTheDailyCap() {
        when(gameRepository.countByUser_IdAndPlayedAtAfter(
                any(Long.class), any(LocalDateTime.class)))
                .thenReturn((long) GameService.MAX_XP_GAMES_PER_DAY);

        GameResultResponse response = service.calculateResult(validRequest(), 1L);

        assertEquals(0, user.getTotalXp());
        assertEquals(0, response.getEarnedXp());
        verify(gameRepository).save(any(GameResult.class));
    }

    @Test
    void rejectsAWpmThatTheCharactersCannotProduce() {
        GameResultRequest request = validRequest();
        request.setWpm(200);

        assertThrows(IllegalArgumentException.class,
                () -> service.calculateResult(request, 1L));
        verify(gameRepository, never()).save(any(GameResult.class));
    }

    @Test
    void rejectsAnAccuracyThatTheCharactersDoNotMatch() {
        GameResultRequest request = validRequest();
        request.setIncorrectCharacters(250);   // really 50% accuracy

        assertThrows(IllegalArgumentException.class,
                () -> service.calculateResult(request, 1L));
    }

    @Test
    void rejectsAGameThatLastedOverAnHour() {
        GameResultRequest request = validRequest();
        request.setDurationSeconds(3601);

        assertThrows(IllegalArgumentException.class,
                () -> service.calculateResult(request, 1L));
    }
}
