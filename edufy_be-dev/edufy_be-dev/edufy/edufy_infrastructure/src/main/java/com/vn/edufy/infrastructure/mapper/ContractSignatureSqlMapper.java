package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.ContractSignature;
import com.vn.edufy.infrastructure.entity.ContractSignatureSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ContractSignatureSqlMapper {
    ContractSignatureSql toEntity(ContractSignature domain);
    ContractSignature toDomain(ContractSignatureSql entity);
}
