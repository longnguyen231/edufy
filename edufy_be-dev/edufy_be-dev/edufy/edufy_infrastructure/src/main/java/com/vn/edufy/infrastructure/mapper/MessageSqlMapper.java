package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Message;
import com.vn.edufy.infrastructure.entity.MessageSql;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface MessageSqlMapper {
    MessageSql to(Message message);
    Message from(MessageSql messageSql);
}
