package com.vn.edufy.business.mapper;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.user.UserDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface UserMapper {
    UserDTO fromStudent(Student student);
    UserDTO fromTutor(Tutor tutor);
}
