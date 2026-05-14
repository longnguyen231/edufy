package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Admin;
import com.vn.edufy.infrastructure.entity.AdminSql;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface AdminSqlMapper {
    AdminSql to(Admin admin);

    @Mapping(target = "isDeleted", ignore = true)
    Admin from(AdminSql adminSql);
}
