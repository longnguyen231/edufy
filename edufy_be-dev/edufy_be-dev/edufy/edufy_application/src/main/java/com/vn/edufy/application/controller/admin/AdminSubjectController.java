package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.common.DeleteRequest;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.dto.response.common.RecycleResponse;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectCreateRequestDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectSearchRequestDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectUpdateRequestDTO;
import com.vn.edufy.business.dto.subject.SubjectAdminResponseDTO;
import com.vn.edufy.business.service.SubjectService;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@RestController
@RequestMapping("/v1/admin/subjects")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SCHEDULE') or hasRole('ADMIN')")
public class AdminSubjectController {
    private final SubjectService subjectService;

    @PostMapping
    public BaseResponse<SubjectAdminResponseDTO> create(@RequestBody @Valid AdminSubjectCreateRequestDTO request) {
        return BaseResponse.success(subjectService.createAdminSubject(request));
    }

    @PutMapping("/{id}")
    public BaseResponse<SubjectAdminResponseDTO> update(@PathVariable String id, @RequestBody @Valid AdminSubjectUpdateRequestDTO request) {
        return BaseResponse.success(subjectService.updateAdminSubject(id, request));
    }

    @DeleteMapping("/{id}")
    public BaseResponse<RecycleResponse> delete(@PathVariable String id, @RequestBody(required = false) DeleteRequest request) {
        DeleteRequest working = request != null ? request : new DeleteRequest();
        var record = subjectService.deleteSubject(id, buildMetadata("SUBJECT", id, working));
        return BaseResponse.success(new RecycleResponse(record != null ? record.getId() : null));
    }

    @GetMapping
    public BaseResponse<PageResponse<SubjectAdminResponseDTO>> search(
            @ModelAttribute @Valid AdminSubjectSearchRequestDTO request
    ) {
        return BaseResponse.success(PageResponse.from(subjectService.searchAdminSubjects(request)));
    }

    @GetMapping("/export")
    public org.springframework.http.ResponseEntity<byte[]> export(
            @ModelAttribute AdminSubjectSearchRequestDTO request,
            @RequestParam(value = "sort", required = false) String sort
    ) {
        if (request != null && sort != null) {
            request.setSort(sort);
        }
        byte[] data = subjectService.exportSubjects(request);
        String filename = "subjects_" + LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".xlsx";
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(org.springframework.http.MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

    private DeletionMetadataDTO buildMetadata(String entityType, String id, DeleteRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String adminId = auth != null ? auth.getName() : "unknown";
        return DeletionMetadataDTO.builder()
                .entityType(entityType)
                .entityId(id)
                .module(request.getModule())
                .reason(request.getReason())
                .deletedBy(adminId)
                .build();
    }
}
