package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.infrastructure.entity.SubjectSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface SubjectSqlMapper {
    Subject from(SubjectSql subjectSql);
    SubjectSql to(Subject subject);
}
