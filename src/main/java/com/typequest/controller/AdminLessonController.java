package com.typequest.controller;

import com.typequest.dto.CurriculumDtos.LessonDto;
import com.typequest.dto.CurriculumDtos.LessonInput;
import com.typequest.service.AuditService;
import com.typequest.service.CurriculumService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Admin editing of lesson text. Lessons cannot be added or removed here.
@RestController
@RequestMapping("/api/admin/lessons")
@PreAuthorize("hasRole('ADMIN')")
public class AdminLessonController {

    private final CurriculumService curriculumService;

    private final AuditService auditService;

    public AdminLessonController(CurriculumService curriculumService, AuditService auditService) {
        this.curriculumService = curriculumService;
        this.auditService = auditService;
    }

    @PutMapping("/{id}")
    public LessonDto update(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String id,
            @Valid @RequestBody LessonInput input
    ) {
        LessonDto lesson = curriculumService.updateLesson(id, input);

        auditService.record(Long.valueOf(jwt.getSubject()), "UPDATE_LESSON", "LESSON", null,
                id, null);

        return lesson;
    }
}
