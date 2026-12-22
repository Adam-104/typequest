package com.typequest.service;

import com.typequest.dto.AdminDtos.AuditRow;
import com.typequest.dto.AdminDtos.PageOf;
import com.typequest.model.AuditLog;
import com.typequest.model.User;
import com.typequest.repository.AuditLogRepository;
import com.typequest.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuditServiceTest {

    private AuditLogRepository auditLogRepository;
    private UserRepository userRepository;
    private AuditService service;

    @BeforeEach
    void setUp() {
        auditLogRepository = mock(AuditLogRepository.class);
        userRepository = mock(UserRepository.class);
        service = new AuditService(auditLogRepository, userRepository);
    }

    @Test
    void recordCopiesTheAdminNameAndTheDetails() {
        User admin = new User();
        admin.setUsername("boss");
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        service.record(1L, "RESET_XP", "USER", 7L, "ace", "details");

        ArgumentCaptor<AuditLog> saved = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(saved.capture());

        AuditLog entry = saved.getValue();

        assertEquals(1L, entry.getAdminId());
        assertEquals("boss", entry.getAdminUsername());
        assertEquals("RESET_XP", entry.getAction());
        assertEquals("USER", entry.getTargetType());
        assertEquals(7L, entry.getTargetId());
        assertEquals("ace", entry.getTargetLabel());
        assertEquals("details", entry.getDetails());
    }

    @Test
    void recordCutsTextsThatAreTooLongForTheColumns() {
        service.record(1L, "A", "USER", 1L, "x".repeat(400), "y".repeat(900));

        ArgumentCaptor<AuditLog> saved = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(saved.capture());

        assertEquals(150, saved.getValue().getTargetLabel().length());
        assertEquals(500, saved.getValue().getDetails().length());
    }

    @Test
    void aDeletedAdminStillGetsALabel() {
        service.record(99L, "A", "USER", 1L, null, null);

        ArgumentCaptor<AuditLog> saved = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(saved.capture());

        assertEquals("(deleted admin)", saved.getValue().getAdminUsername());
        assertNull(saved.getValue().getDetails());
    }

    @Test
    void aFailingLogWriteNeverBreaksTheAdminAction() {
        when(auditLogRepository.save(any())).thenThrow(new IllegalStateException("db down"));

        assertDoesNotThrow(() -> service.record(1L, "A", "USER", 1L, null, null));
    }

    @Test
    void listMapsRowsAndKeepsPagingInfo() {
        AuditLog entry = new AuditLog();
        entry.setAdminUsername("boss");
        entry.setAction("RESET_XP");
        entry.setTargetType("USER");

        when(auditLogRepository.findAllByOrderByCreatedAtDescIdDesc(any()))
                .thenReturn(new PageImpl<>(List.of(entry), PageRequest.of(0, 20), 1));

        PageOf<AuditRow> page = service.list(0, 20);

        assertEquals(1, page.total());
        assertEquals("boss", page.items().get(0).admin());
        assertEquals("RESET_XP", page.items().get(0).action());
    }
}
