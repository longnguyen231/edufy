package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.ContractHistory;
import com.vn.edufy.infrastructure.entity.ContractHistorySql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ContractHistorySqlMapper {
    ContractHistorySql toEntity(ContractHistory domain);

    ContractHistory toDomain(ContractHistorySql entity);
}
