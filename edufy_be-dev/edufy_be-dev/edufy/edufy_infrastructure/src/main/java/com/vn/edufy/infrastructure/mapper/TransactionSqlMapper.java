package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.infrastructure.entity.TransactionSql;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface TransactionSqlMapper {
    @Mapping(target = "expiresAt", source = "expiresAt")
    TransactionSql to(Transaction transaction);

    @Mapping(target = "expiresAt", source = "expiresAt")
    Transaction from(TransactionSql transactionSql);
}
