package com.typequest.controller;

import com.typequest.dto.AdminDtos.*;
import com.typequest.model.Achievement;
import com.typequest.service.AdminService;
import com.typequest.service.AuditService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Everything under /api/admin needs the ADMIN role (checked on the server,
// whatever the frontend shows).
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final AuditService auditService;

    public AdminController(AdminService adminService, AuditService auditService) {
        this.adminService = adminService;
        this.auditService = auditService;
    }

    private static Long adminId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    private static String snippet(String text) {
        if (text == null) {
            return "";
        }

        return text.length() <= 60 ? text : text.substring(0, 57) + "...";
    }

    @GetMapping("/test")
    public String testAdminAccess() {
        return "Welcome to the TypeQuest Admin Dashboard!";
    }

    @GetMapping("/stats")
    public Stats stats() {
        return adminService.stats();
    }

    // ---- Users ----

    @GetMapping("/users")
    public PageOf<UserRow> users(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return adminService.users(q, page, size);
    }

    @PatchMapping("/users/{id}")
    public UserRow updateUser(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody UserUpdate update
    ) {
        UserRow row = adminService.updateUser(adminId(jwt), id, update);

        StringBuilder changes = new StringBuilder();

        if (update.disabled() != null) {
            changes.append(update.disabled() ? "disabled the account; " : "enabled the account; ");
        }

        if (update.leaderboardBanned() != null) {
            changes.append(update.leaderboardBanned()
                    ? "banned from the leaderboard; " : "restored to the leaderboard; ");
        }

        if (update.role() != null) {
            changes.append("role set to ").append(update.role()).append("; ");
        }

        auditService.record(adminId(jwt), "UPDATE_USER", "USER", row.id(), row.username(),
                changes.length() == 0 ? "no change" : changes.toString().trim());

        return row;
    }

    @PostMapping("/users/{id}/unlock")
    public UserRow unlock(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        UserRow row = adminService.unlockUser(id);

        auditService.record(adminId(jwt), "UNLOCK_USER", "USER", row.id(), row.username(), null);

        return row;
    }

    @PostMapping("/users/{id}/reset-xp")
    public UserRow resetXp(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        UserRow row = adminService.resetXp(id);

        auditService.record(adminId(jwt), "RESET_XP", "USER", row.id(), row.username(), null);

        return row;
    }

    // ---- Game results ----

    @GetMapping("/games")
    public PageOf<GameRow> games(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return adminService.games(page, size);
    }

    @DeleteMapping("/games/{id}")
    public ResponseEntity<Void> deleteGame(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        String description = adminService.deleteGame(id);

        auditService.record(adminId(jwt), "DELETE_GAME_RESULT", "GAME_RESULT", id, description, null);

        return ResponseEntity.noContent().build();
    }

    // ---- Achievements (edit only: unlocking is decided in code) ----

    @PutMapping("/achievements/{id}")
    public Achievement updateAchievement(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody AchievementUpdate update
    ) {
        Achievement achievement = adminService.updateAchievement(id, update);

        auditService.record(adminId(jwt), "UPDATE_ACHIEVEMENT", "ACHIEVEMENT", id,
                achievement.getName(), "XP reward " + achievement.getXpReward());

        return achievement;
    }

    // ---- Typing passages ----

    @GetMapping("/passages")
    public List<PassageRow> passages() {
        return adminService.passages();
    }

    @PostMapping("/passages")
    public ResponseEntity<PassageRow> createPassage(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PassageInput input
    ) {
        PassageRow row = adminService.createPassage(input);

        auditService.record(adminId(jwt), "CREATE_PASSAGE", "PASSAGE", row.id(),
                snippet(row.text()), "category " + row.category());

        return ResponseEntity.status(HttpStatus.CREATED).body(row);
    }

    @PutMapping("/passages/{id}")
    public PassageRow updatePassage(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody PassageInput input
    ) {
        PassageRow row = adminService.updatePassage(id, input);

        auditService.record(adminId(jwt), "UPDATE_PASSAGE", "PASSAGE", id,
                snippet(row.text()), "category " + row.category() + ", active " + row.active());

        return row;
    }

    @DeleteMapping("/passages/{id}")
    public ResponseEntity<Void> deletePassage(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        adminService.deletePassage(id);

        auditService.record(adminId(jwt), "DELETE_PASSAGE", "PASSAGE", id, null, null);

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/passages/import")
    public ImportResult importPassages(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PassageImport request
    ) {
        ImportResult result = adminService.importPassages(request.passages());

        auditService.record(adminId(jwt), "IMPORT_PASSAGES", "PASSAGE", null, null,
                result.added() + " added, " + result.skipped() + " skipped");

        return result;
    }

    // ---- Audit log ----

    @GetMapping("/audit-log")
    public PageOf<AuditRow> auditLog(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return auditService.list(page, size);
    }
}
