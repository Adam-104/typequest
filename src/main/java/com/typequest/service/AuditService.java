package com.typequest.service;

import com.typequest.dto.AdminDtos.AuditRow;
import com.typequest.dto.AdminDtos.PageOf;
import com.typequest.model.AuditLog;
import com.typequest.repository.AuditLogRepository;
import com.typequest.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// The admin audit log: who changed what, and when.
@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);
    private static final int MAX_PAGE_SIZE = 100;

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    // Writing the log must never undo or block the admin's action, so a
    // failure here is logged and swallowed.
    public void record(Long adminId, String action, String targetType,
                       Long targetId, String targetLabel, String details) {
        try {
            AuditLog entry = new AuditLog();

            entry.setAdminId(adminId);
            entry.setAdminUsername(adminName(adminId));
            entry.setAction(limit(action, 50));
            entry.setTargetType(limit(targetType, 30));
            entry.setTargetId(targetId);
            entry.setTargetLabel(limit(targetLabel, 150));
            entry.setDetails(limit(details, 500));

            auditLogRepository.save(entry);
        } catch (RuntimeException exception) {
            log.warn("Could not write the audit log entry {}: {}", action, exception.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public PageOf<AuditRow> list(int page, int size) {
        var result = auditLogRepository.findAllByOrderByCreatedAtDescIdDesc(
                PageRequest.of(Math.max(0, page), Math.min(MAX_PAGE_SIZE, Math.max(1, size))));

        return new PageOf<>(
                result.getContent().stream().map(AuditService::toRow).toList(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements()
        );
    }

    private String adminName(Long adminId) {
        if (adminId == null) {
            return "(unknown)";
        }

        return userRepository.findById(adminId)
                .map(user -> user.getUsername())
                .orElse("(deleted admin)");
    }

    private static AuditRow toRow(AuditLog entry) {
        return new AuditRow(
                entry.getId(),
                entry.getAdminUsername(),
                entry.getAction(),
                entry.getTargetType(),
                entry.getTargetId(),
                entry.getTargetLabel(),
                entry.getDetails(),
                entry.getCreatedAt()
        );
    }

    private static String limit(String value, int max) {
        if (value == null) {
            return null;
        }

        return value.length() <= max ? value : value.substring(0, max);
    }
}
