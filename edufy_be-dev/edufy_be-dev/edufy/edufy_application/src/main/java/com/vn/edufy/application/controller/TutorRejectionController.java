package com.vn.edufy.application.controller;

import com.vn.edufy.business.service.AdminRejectionService;
import com.vn.edufy.common.dto.RejectionMailRequestDTO;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/tutors")
public class TutorRejectionController {

    private final AdminRejectionService rejectionService;

    public TutorRejectionController(AdminRejectionService rejectionService) {
        this.rejectionService = rejectionService;
    }

//    @PostMapping("/{id}/reject")
//    public ResponseEntity<?> rejectTutor(
//            @PathVariable String id,
//            @RequestParam String reason
//    ) {
//        rejectionService.reject(id, reason);
//        return ResponseEntity.ok(Map.of(
//                "id", id,
//                "message", "Hồ sơ đã bị từ chối và email đã được gửi cho ứng viên."
//        ));
//    }
        @PostMapping("/{id}/reject")
        public ResponseEntity<?> rejectTutor(
                @PathVariable String id,
                @RequestBody RejectionMailRequestDTO body
        ) {
            rejectionService.reject(id, body.getReason());
            return ResponseEntity.ok(Map.of(
                    "id", id,
                    "message", "Hồ sơ đã bị từ chối và email đã được gửi cho ứng viên."
            ));
        }
}
