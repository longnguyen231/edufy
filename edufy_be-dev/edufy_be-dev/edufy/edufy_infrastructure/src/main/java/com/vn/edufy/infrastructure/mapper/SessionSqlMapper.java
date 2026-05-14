package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Session;
import com.vn.edufy.infrastructure.entity.SessionSql;
import org.mapstruct.Mapper;


@Mapper(componentModel = "spring")
public interface SessionSqlMapper {
    Session from(SessionSql sessionSql);
    SessionSql to(Session session);
}
