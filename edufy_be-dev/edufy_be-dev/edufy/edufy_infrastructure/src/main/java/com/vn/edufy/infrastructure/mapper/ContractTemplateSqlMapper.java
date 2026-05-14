package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.ContractTemplate;
import com.vn.edufy.infrastructure.entity.ContractTemplateSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ContractTemplateSqlMapper {
    ContractTemplateSql toEntity(ContractTemplate domain);
    ContractTemplate toDomain(ContractTemplateSql entity);
}
