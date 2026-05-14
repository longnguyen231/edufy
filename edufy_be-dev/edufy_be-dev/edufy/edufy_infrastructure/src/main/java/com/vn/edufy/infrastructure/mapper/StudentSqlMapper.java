package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.infrastructure.entity.StudentSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface StudentSqlMapper {

    StudentSql to(Student student);

    Student from(StudentSql studentSql);
}
