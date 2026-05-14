package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.infrastructure.entity.TutorSql;
import org.mapstruct.AfterMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface TutorSqlMapper {
    @Mapping(target = "isVerified", source = "verified")
    @Mapping(target = "subscriptionBoostWeight", ignore = true)
    TutorSql to(Tutor tutor);

    @Mapping(target = "verified", source = "isVerified")
    @Mapping(target = "studentCount", ignore = true)
    @Mapping(target = "favouriteCount", ignore = true)
    Tutor from(TutorSql tutorSql);

    @AfterMapping
    default void ensureStatus(@MappingTarget TutorSql tutorSql) {
        if (tutorSql != null && tutorSql.getStatus() == null) {
            tutorSql.setStatus(Status.PENDING);
        }
    }
}
