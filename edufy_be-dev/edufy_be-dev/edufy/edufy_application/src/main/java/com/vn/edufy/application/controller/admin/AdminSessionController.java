package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.admin.*;
import com.vn.edufy.application.dto.admin.AdminSessionDetailDTO;
import com.vn.edufy.application.dto.admin.command.AdminSessionNoteCommandDTO;
import com.vn.edufy.application.dto.admin.command.AdminSessionStatusUpdateCommandDTO;
import com.vn.edufy.application.dto.admin.criteria.AdminSessionSearchCriteriaDTO;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.mapper.admin.AdminCriteriaMapper;
import com.vn.edufy.application.mapper.admin.AdminSessionApiMapper;
import com.vn.edufy.application.mapper.admin.AdminSessionMapper;
import com.vn.edufy.application.mapper.admin.AdminSessionSearchMapper;
import com.vn.edufy.business.dto.admin.command.SessionStatusUpdateDomainCommandDTO;
import com.vn.edufy.business.service.admin.AdminSessionService;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/admin/sessions")
@PreAuthorize("hasRole('ADMIN') or hasRole('SCHEDULE')")
public class AdminSessionController {

    private final AdminSessionService adminSessionService;
    private final AdminSessionMapper adminSessionMapper;
    private final AdminCriteriaMapper adminCriteriaMapper;
    private final AdminSessionSearchMapper adminSessionSearchMapper;
    private final AdminSessionApiMapper adminSessionApiMapper;

    @GetMapping
    public BaseResponse<PageResponse<AdminSessionSummaryDTO>> searchSessions(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", required = false) String sort,
            @RequestParam(value = "q", required = false) String keyword,
            @RequestParam(value = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(value = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo,
            @RequestParam(value = "status", required = false) List<String> statusParams,
            @RequestParam(value = "tutorId", required = false) List<String> tutorIdsLegacy,
            @RequestParam(value = "studentId", required = false) List<String> studentIdsLegacy,
            @RequestParam(value = "paymentStatus", required = false) List<String> paymentStatusParams,
            @ModelAttribute @Valid AdminSessionSearchCriteriaDTO criteria) {
        AdminSessionSearchCriteriaDTO working = criteria != null ? criteria : new AdminSessionSearchCriteriaDTO();
        var businessCriteria = adminCriteriaMapper.toBusiness(
                adminSessionSearchMapper.enrichCriteria(
                        working, keyword, dateFrom, dateTo,
                        statusParams, tutorIdsLegacy, studentIdsLegacy, paymentStatusParams
                )
        );
        var result = adminSessionService.searchSessions(businessCriteria, page, size, sort)
                .map(adminSessionApiMapper::toApi);
        return BaseResponse.success(PageResponse.from(result));
    }

    @GetMapping("/{sessionId}")
    public BaseResponse<AdminSessionDetailDTO> getSessionDetail(@PathVariable String sessionId) {
        return BaseResponse.success(adminSessionApiMapper.toApi(adminSessionService.getSessionDetail(sessionId)));
    }

    @GetMapping("/{sessionId}/timeline")
    public BaseResponse<List<SessionTimelineEventDTO>> getSessionTimeline(@PathVariable String sessionId) {
        return BaseResponse.success(
                adminSessionService.getSessionTimeline(sessionId).stream()
                        .map(adminSessionApiMapper::toTimelineEvent)
                        .toList()
        );
    }

    @GetMapping("/metrics")
    public BaseResponse<AdminSessionMetricsDTO> getSessionMetrics() {
        return BaseResponse.success(adminSessionApiMapper.toMetrics(adminSessionService.getSessionMetrics()));
    }

    @GetMapping("/export")
    public org.springframework.http.ResponseEntity<byte[]> exportSessions(
            @RequestParam(value = "page", required = false) Integer page,
            @RequestParam(value = "size", required = false) Integer size,
            @RequestParam(value = "sort", required = false) String sort,
            @RequestParam(value = "q", required = false) String keyword,
            @RequestParam(value = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(value = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo,
            @RequestParam(value = "status", required = false) List<String> statusParams,
            @RequestParam(value = "tutorId", required = false) List<String> tutorIdsLegacy,
            @RequestParam(value = "studentId", required = false) List<String> studentIdsLegacy,
            @RequestParam(value = "paymentStatus", required = false) List<String> paymentStatusParams,
            @ModelAttribute AdminSessionSearchCriteriaDTO criteria) {
        AdminSessionSearchCriteriaDTO working = criteria != null ? criteria : new AdminSessionSearchCriteriaDTO();
        var businessCriteria = adminCriteriaMapper.toBusiness(
                adminSessionSearchMapper.enrichCriteria(
                        working, keyword, dateFrom, dateTo,
                        statusParams, tutorIdsLegacy, studentIdsLegacy, paymentStatusParams
                )
        );
        byte[] data = adminSessionService.exportSessions(businessCriteria, page, size, sort);
        String filename = "sessions_" + LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".xlsx";
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(org.springframework.http.MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

    @PatchMapping("/{sessionId}/status")
    public BaseResponse<Void> updateSessionStatus(@PathVariable String sessionId,
                                                  @RequestBody @Valid AdminSessionStatusUpdateCommandDTO request) {
        request.setSessionId(sessionId);
        SessionStatusUpdateDomainCommandDTO command = adminSessionMapper.toDomainCommand(request);
        adminSessionService.updateSessionStatus(command);
        return BaseResponse.success();
    }

    @PostMapping("/{sessionId}/notes")
    public BaseResponse<AdminSessionNoteDTO> addNote(@PathVariable String sessionId,
                                                     @RequestBody @Valid AdminSessionNoteCommandDTO request) {
        request.setSessionId(sessionId);
        return BaseResponse.success(
                adminSessionApiMapper.toApi(
                        adminSessionService.addSessionNote(sessionId, adminSessionApiMapper.toBiz(request))
                )
        );
    }

    @GetMapping("/{sessionId}/notes")
    public BaseResponse<List<AdminSessionNoteDTO>> listNotes(@PathVariable String sessionId) {
        return BaseResponse.success(
                adminSessionService.getSessionNotes(sessionId).stream()
                        .map(adminSessionApiMapper::toApi)
                        .toList()
        );
    }

    @DeleteMapping("/notes/{noteId}")
    public BaseResponse<Void> deleteNote(@PathVariable String noteId) {
        adminSessionService.deleteSessionNote(noteId);
        return BaseResponse.success();
    }

    @PostMapping("/{sessionId}/reschedule")
    public BaseResponse<Void> rescheduleSession(@PathVariable String sessionId) {
        return BaseResponse.success();
    }

    @PostMapping("/{sessionId}/complete")
    public BaseResponse<AdminSessionDetailDTO> completeSession(@PathVariable String sessionId) {
        SessionStatusUpdateDomainCommandDTO command = SessionStatusUpdateDomainCommandDTO.builder()
                .sessionId(sessionId)
                .targetStatus("COMPLETED")
                .reason("Admin marked as completed")
                .build();
        adminSessionService.updateSessionStatus(command);
        var detail = adminSessionService.getSessionDetail(sessionId);
        return BaseResponse.success(adminSessionApiMapper.toApi(detail));
    }

    @PostMapping("/{sessionId}/cancel")
    public BaseResponse<Void> cancelSession(@PathVariable String sessionId) {
        return BaseResponse.success();
    }

    @PostMapping("/{sessionId}/refund")
    public BaseResponse<Void> refundSession(@PathVariable String sessionId) {
        return BaseResponse.success();
    }

    @PostMapping("/{sessionId}/notify")
    public BaseResponse<Void> notifyParticipants(@PathVariable String sessionId) {
        return BaseResponse.success();
    }
}
