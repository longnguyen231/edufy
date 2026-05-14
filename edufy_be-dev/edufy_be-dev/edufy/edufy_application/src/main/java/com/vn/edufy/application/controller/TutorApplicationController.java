package com.vn.edufy.application.controller;

import com.vn.edufy.application.dto.request.tutor.TutorApplicationRequestDTO;
import com.vn.edufy.application.dto.response.tutor.TutorApplicationResponseDTO;
import com.vn.edufy.application.mapper.TutorReqResMapper;
import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.service.TutorApplicationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/tutor-applications")
@RequiredArgsConstructor
public class TutorApplicationController {

    private final TutorApplicationService tutorApplicationService;
    private final TutorReqResMapper tutorReqResMapper;

    @PostMapping
    public ResponseEntity<TutorApplicationResponseDTO> apply(@RequestBody @Valid TutorApplicationRequestDTO request) {
        TutorApplication application = tutorReqResMapper.to(request);
        var saved = tutorApplicationService.apply(application);
        return ResponseEntity.ok(new TutorApplicationResponseDTO(saved.getId(), "Nộp hồ sơ thành công."));
    }
}

