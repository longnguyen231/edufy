package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.subject.CreateSubjectRequestDTO;
import com.vn.edufy.application.dto.response.subject.SubjectResponseDTO;
import com.vn.edufy.application.mapper.SubjectReqResMapper;
import com.vn.edufy.business.service.SubjectService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/subjects")
@RequiredArgsConstructor
public class SubjectController {
    private final SubjectService subjectService;
    private final SubjectReqResMapper subjectReqResMapper;

    @GetMapping
    public BaseResponse<List<SubjectResponseDTO>> getSubjects() {
        var subjects = subjectService.getAllSubjects();
        var response = subjects.stream().map(subjectReqResMapper::to).toList();
        return BaseResponse.success(response);
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public BaseResponse<SubjectResponseDTO> createSubject(@RequestBody CreateSubjectRequestDTO request) {
        var subject = subjectReqResMapper.from(request);
        var createdSubject = subjectService.createSubject(subject);
        var responseDTO = subjectReqResMapper.to(createdSubject);
        return BaseResponse.success(responseDTO);
    }
}
