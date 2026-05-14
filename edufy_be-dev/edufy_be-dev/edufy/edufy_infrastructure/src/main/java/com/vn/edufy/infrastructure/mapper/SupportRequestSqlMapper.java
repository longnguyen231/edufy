package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.SupportRequest;
import com.vn.edufy.infrastructure.entity.SupportRequestSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface SupportRequestSqlMapper {
    SupportRequestSql to(SupportRequest supportRequest);
    SupportRequest from(SupportRequestSql supportRequestSql);
}
