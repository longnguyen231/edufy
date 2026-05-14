package com.vn.edufy.application.controller;

import com.vn.edufy.business.service.AdminApprovalService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/tutors")
public class TutorApprovalController {

    private final AdminApprovalService approvalService;

    public TutorApprovalController(AdminApprovalService approvalService) {
        this.approvalService = approvalService;
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<?> approveTutor(@PathVariable String id) {
        approvalService.approve(id);
        return ResponseEntity.ok(Map.of(
                "id", id,
                "message", "Hồ sơ đã được duyệt thành công."
        ));
    }
}

