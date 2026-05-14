package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.student.EditStudentRequestDTO;
import com.vn.edufy.application.dto.response.student.StudentResponse;
import com.vn.edufy.application.mapper.StudentReqResMapper;
import com.vn.edufy.business.service.StudentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

@Slf4j
@RestController
@RequestMapping("/v1/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;
    private final StudentReqResMapper studentReqResMapper;

    @PreAuthorize("hasRole('STUDENT')")
    @GetMapping("{id}")
    public BaseResponse<StudentResponse> getStudentById(@PathVariable String id) {
        return BaseResponse.success(studentReqResMapper.from(studentService.findStudentByAccountId(id)));
    }

    @PreAuthorize("hasRole('STUDENT')")
    @PutMapping("{id}")
    public BaseResponse<StudentResponse> editStudentProfile(@PathVariable String id,
                                          @RequestBody @Valid EditStudentRequestDTO editStudentRequestDTO) {
        var student = studentService.editStudent(id,
                studentReqResMapper.toDomainEdit(editStudentRequestDTO));
        return BaseResponse.success(studentReqResMapper.from(student));
    }

    @PreAuthorize("hasRole('STUDENT')")
    @GetMapping("avatar")
    public BaseResponse<String> getStudentByAccountId() {
        String avatar = studentService.getAvatar();
        return BaseResponse.success(avatar, "Success");
    }
}
