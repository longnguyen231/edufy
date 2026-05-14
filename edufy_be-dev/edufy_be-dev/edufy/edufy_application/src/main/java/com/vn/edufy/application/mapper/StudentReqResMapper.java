package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.student.EditStudentRequestDTO;
import com.vn.edufy.application.dto.request.student.StudentRequestDTO;
import com.vn.edufy.application.dto.response.student.StudentResponseDTO;
import com.vn.edufy.application.dto.response.student.StudentResponse;
import com.vn.edufy.business.domain.Student;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface StudentReqResMapper {
    Student toDomain(StudentRequestDTO studentRequestDTO);
    StudentResponseDTO fromDomain(Student student);
    StudentResponse from(Student student);
    Student toDomainEdit(EditStudentRequestDTO editStudentRequestDTO);}
