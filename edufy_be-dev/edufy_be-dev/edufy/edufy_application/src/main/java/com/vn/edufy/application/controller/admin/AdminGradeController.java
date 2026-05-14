package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.common.DeleteRequest;
import com.vn.edufy.application.dto.request.admin.grade.AdminGradeSearchRequestDTO;
import com.vn.edufy.application.dto.request.grade.CreateGradeRequestDTO;
import com.vn.edufy.application.dto.request.grade.UpdateGradeRequestDTO;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.dto.response.common.RecycleResponse;
import com.vn.edufy.application.dto.response.grade.GradeAdminResponseDTO;
import com.vn.edufy.application.mapper.AdminGradeReqResMapper;
import com.vn.edufy.application.mapper.GradeReqResMapper;
import com.vn.edufy.business.dto.grade.AdminGradeResponseDTO;
import com.vn.edufy.business.service.GradeService;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@RestController
@RequestMapping("/v1/admin/grades")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SCHEDULE') or hasRole('ADMIN')")
public class AdminGradeController {
    private final GradeService gradeService;
    private final GradeReqResMapper gradeReqResMapper;
    private final AdminGradeReqResMapper adminGradeReqResMapper;

    @PostMapping
    public BaseResponse<GradeAdminResponseDTO> create(@RequestBody @Valid CreateGradeRequestDTO request) {
        var grade = gradeReqResMapper.from(request);
        AdminGradeResponseDTO view = gradeService.toAdminResponse(gradeService.createGrade(grade));
        return BaseResponse.success(adminGradeReqResMapper.toAdminResponse(view));
    }

    @PutMapping("/{id}")
    public BaseResponse<GradeAdminResponseDTO> update(@PathVariable String id, @RequestBody @Valid UpdateGradeRequestDTO request) {
        var grade = gradeReqResMapper.fromUpdate(request);
        AdminGradeResponseDTO view = gradeService.toAdminResponse(gradeService.updateGrade(id, grade));
        return BaseResponse.success(adminGradeReqResMapper.toAdminResponse(view));
    }

    @DeleteMapping("/{id}")
    public BaseResponse<RecycleResponse> delete(@PathVariable String id, @RequestBody(required = false) DeleteRequest request) {
        DeleteRequest working = request != null ? request : new DeleteRequest();
        var record = gradeService.deleteGrade(id, working.getModule(), working.getReason(), resolveAdminId());
        return BaseResponse.success(new RecycleResponse(record != null ? record.getId() : null));
    }

    @GetMapping
    public BaseResponse<PageResponse<GradeAdminResponseDTO>> search(AdminGradeSearchRequestDTO request,
                                                                    @RequestParam(value = "page", defaultValue = "0") int page,
                                                                    @RequestParam(value = "size", defaultValue = "20") int size,
                                                                    @RequestParam(value = "sort", defaultValue = "createdDate,desc") String sort) {
        var result = gradeService.searchAdmin(request.getKeyword(), page, size, sort)
                .map(adminGradeReqResMapper::toAdminResponse);
        return BaseResponse.success(PageResponse.from(result));
    }

    @GetMapping("/export")
    public org.springframework.http.ResponseEntity<byte[]> export(
            @RequestParam(value = "keyword", required = false) String keyword
    ) {
        byte[] data = gradeService.exportGrades(keyword);
        String filename = "grades_" + LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".xlsx";
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(org.springframework.http.MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

    private String resolveAdminId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : "unknown";
    }
}
