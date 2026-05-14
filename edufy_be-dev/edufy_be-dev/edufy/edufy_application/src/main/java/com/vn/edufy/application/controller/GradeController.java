package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.grade.CreateGradeRequestDTO;
import com.vn.edufy.application.dto.response.grade.GradeResponseDTO;
import com.vn.edufy.application.dto.response.grade.GradeWithSubjectResponseDTO;
import com.vn.edufy.application.mapper.GradeReqResMapper;
import com.vn.edufy.business.service.GradeService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/grades")
@RequiredArgsConstructor
public class GradeController {
    private final GradeService gradeService;
    private final GradeReqResMapper gradeReqResMapper;

    @GetMapping
    public BaseResponse<List<GradeResponseDTO>> getAllGrades() {
        var grades = gradeService.search("", Pageable.unpaged());
        var responseDTOs = grades.stream()
                .map(gradeReqResMapper::to)
                .toList();
        return BaseResponse.success(responseDTOs);
    }

    @GetMapping("/{id}")
    public BaseResponse<GradeWithSubjectResponseDTO> getGradeWithSubjectById(@PathVariable String id) {
        var grade = gradeService.getById(id);
        var responseDTO = gradeReqResMapper.toWithSubjects(grade);
        return BaseResponse.success(responseDTO);
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public BaseResponse<GradeResponseDTO> createGrade(@RequestBody CreateGradeRequestDTO request) {
        var grade = gradeReqResMapper.from(request);
        var createdGrade = gradeService.createGrade(grade);
        var responseDTO = gradeReqResMapper.to(createdGrade);
        return BaseResponse.success(responseDTO);
    }
}
