package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.infrastructure.entity.ContractSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ContractSqlMapper {
    ContractSql toEntity(Contract domain);
    Contract toDomain(ContractSql entity);
}
