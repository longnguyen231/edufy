package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.business.dto.student.admin.AdminStudentDetailViewDTO;
import com.vn.edufy.business.dto.student.admin.AdminStudentSearchRequestDTO;
import com.vn.edufy.business.dto.student.admin.AdminStudentSummaryView;
import com.vn.edufy.business.dto.student.admin.StudentFlagUpdateRequestDTO;
import com.vn.edufy.business.dto.student.admin.StudentResendVerificationRequestDTO;
import com.vn.edufy.business.dto.student.admin.StudentStatusUpdateRequestDTO;
import com.vn.edufy.business.dto.student.admin.StudentProfileUpdateRequestDTO;
import com.vn.edufy.business.service.StudentManagementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;

@RestController
@RequestMapping("/v1/admin/students")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SCHEDULE') or hasRole('ADMIN')")
public class AdminStudentController {

    private final StudentManagementService studentManagementService;

    @GetMapping
    public BaseResponse<PageResponse<AdminStudentSummaryView>> searchStudents(@ModelAttribute @Valid AdminStudentSearchRequestDTO request) {
        return BaseResponse.success(PageResponse.from(studentManagementService.search(request)));
    }

    @GetMapping("/{studentId}")
    public BaseResponse<AdminStudentDetailViewDTO> getStudentDetail(@PathVariable String studentId) {
        return BaseResponse.success(studentManagementService.getDetail(studentId));
    }

    @PatchMapping("/{studentId}/status")
    public BaseResponse<AdminStudentDetailViewDTO> updateStatus(@PathVariable String studentId,
                                                                @RequestBody @Valid StudentStatusUpdateRequestDTO request) {
        return BaseResponse.success(studentManagementService.updateStatus(studentId, request));
    }

    @PutMapping("/{studentId}")
    public BaseResponse<AdminStudentDetailViewDTO> updateProfile(@PathVariable String studentId,
                                                                 @RequestBody @Valid StudentProfileUpdateRequestDTO request) {
        return BaseResponse.success(studentManagementService.updateProfile(studentId, request));
    }

    @PatchMapping("/{studentId}/vip")
    public BaseResponse<AdminStudentDetailViewDTO> updateVip(@PathVariable String studentId,
                                                             @RequestBody(required = false) StudentFlagUpdateRequestDTO request) {
        return BaseResponse.success(studentManagementService.updateVipFlag(studentId, request));
    }

    @PatchMapping("/{studentId}/high-risk")
    public BaseResponse<AdminStudentDetailViewDTO> updateHighRisk(@PathVariable String studentId,
                                                                  @RequestBody(required = false) StudentFlagUpdateRequestDTO request) {
        return BaseResponse.success(studentManagementService.updateHighRiskFlag(studentId, request));
    }

    @PatchMapping("/{studentId}/lock")
    public BaseResponse<AdminStudentDetailViewDTO> lockAccount(@PathVariable String studentId,
                                                               @RequestBody(required = false) StudentFlagUpdateRequestDTO request) {
        return BaseResponse.success(studentManagementService.lockAccount(studentId, request));
    }

    @PatchMapping("/{studentId}/unlock")
    public BaseResponse<AdminStudentDetailViewDTO> unlockAccount(@PathVariable String studentId,
                                                                 @RequestBody(required = false) StudentFlagUpdateRequestDTO request) {
        return BaseResponse.success(studentManagementService.unlockAccount(studentId, request));
    }

    @PostMapping("/{studentId}/resend-verification")
    public BaseResponse<AdminStudentDetailViewDTO> resendVerification(@PathVariable String studentId,
                                                                      @RequestBody(required = false) StudentResendVerificationRequestDTO request) {
        return BaseResponse.success(studentManagementService.resendVerification(studentId, request));
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportStudents(
            @ModelAttribute AdminStudentSearchRequestDTO request
    ) {
        byte[] data = studentManagementService.exportAllStudents(request);
        String filename = "students_" + DateTimeFormatter.ofPattern("yyyyMMdd_HHmm").format(OffsetDateTime.now()) + ".xlsx";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }
}
