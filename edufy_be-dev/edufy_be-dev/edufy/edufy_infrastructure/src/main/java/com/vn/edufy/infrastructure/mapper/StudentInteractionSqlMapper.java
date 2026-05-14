package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.StudentInteraction;
import com.vn.edufy.infrastructure.entity.StudentInteractionSql;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface StudentInteractionSqlMapper {

    @Mapping(target = "eventType", expression = "java(interaction.getEventType() != null ? interaction.getEventType().name() : null)")
    StudentInteractionSql to(StudentInteraction interaction);

    @Mapping(target = "eventType", expression = "java(sql.getEventType() != null ? com.vn.edufy.common.enums.aws.UserEventType.valueOf(sql.getEventType()) : null)")
    StudentInteraction from(StudentInteractionSql sql);
}
