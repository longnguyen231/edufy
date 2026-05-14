package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.infrastructure.entity.TutorSubscriptionSql;
import org.mapstruct.Builder;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", builder = @Builder(disableBuilder = true))
public interface TutorSubscriptionSqlMapper {

    @Mapping(target = "isCurrent", source = "current")
    TutorSubscriptionSql to(TutorSubscription tutorSubscription);

    @Mapping(target = "current", expression = "java(Boolean.TRUE.equals(tutorSubscriptionSql.getIsCurrent()))")
    TutorSubscription from(TutorSubscriptionSql tutorSubscriptionSql);
}
