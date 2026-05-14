package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.TutorSubject;
import com.vn.edufy.infrastructure.entity.TutorSubjectSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface TutorSubjectSqlMapper {
    TutorSubject from(TutorSubjectSql tutorSubjectSql);
    TutorSubjectSql to(TutorSubject tutorSubject);
}
