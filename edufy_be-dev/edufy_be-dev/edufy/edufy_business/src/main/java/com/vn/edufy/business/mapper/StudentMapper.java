package com.vn.edufy.business.mapper;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.dto.auth.RegisterDTO;
import com.vn.edufy.business.dto.student.StudentDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface StudentMapper {
    Student toStudentByRegister(RegisterDTO dto);

    StudentDTO from(Student student);
}
