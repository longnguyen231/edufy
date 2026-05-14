package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.ContractComment;
import com.vn.edufy.infrastructure.entity.ContractCommentSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ContractCommentSqlMapper {
    ContractCommentSql toEntity(ContractComment domain);

    ContractComment toDomain(ContractCommentSql entity);
}
