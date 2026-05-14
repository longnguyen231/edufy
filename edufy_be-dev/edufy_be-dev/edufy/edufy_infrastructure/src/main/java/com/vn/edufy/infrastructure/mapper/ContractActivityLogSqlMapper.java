package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.ContractActivityLog;
import com.vn.edufy.infrastructure.entity.ContractActivityLogSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ContractActivityLogSqlMapper {
    ContractActivityLogSql toEntity(ContractActivityLog domain);

    ContractActivityLog toDomain(ContractActivityLogSql entity);
}
