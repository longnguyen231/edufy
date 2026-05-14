package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.ContractVersion;
import com.vn.edufy.infrastructure.entity.ContractVersionSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ContractVersionSqlMapper {
    ContractVersionSql toEntity(ContractVersion domain);

    ContractVersion toDomain(ContractVersionSql entity);
}
