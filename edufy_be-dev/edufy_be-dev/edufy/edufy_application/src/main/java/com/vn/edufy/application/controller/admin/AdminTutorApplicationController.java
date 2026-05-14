package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.business.dto.tutor.TutorApplicationAdminResponse;
import com.vn.edufy.business.service.TutorApplicationAdminService;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@RestController
@RequestMapping({"/v1/admin/tutor-applications", "/tutor-applications"})
@RequiredArgsConstructor
public class AdminTutorApplicationController {

    private final TutorApplicationAdminService tutorApplicationAdminService;

    @GetMapping
    @PreAuthorize("hasRole('SCHEDULE') or hasRole('ADMIN')")
    public BaseResponse<List<TutorApplicationAdminResponse>> getAll(@RequestParam(value = "page", required = false) @Min(0) Integer page,
                                                                     @RequestParam(value = "size", required = false) @Min(1) Integer size) {
        return BaseResponse.success(tutorApplicationAdminService.findAll());
    }

    @GetMapping("/export")
    @PreAuthorize("hasRole('SCHEDULE') or hasRole('ADMIN')")
    public ResponseEntity<byte[]> export() {
        byte[] data = tutorApplicationAdminService.exportAll();

        String filename = "tutor_applications_" + LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".xlsx";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }
}
