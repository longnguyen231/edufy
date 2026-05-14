package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.BankAccount;
import com.vn.edufy.infrastructure.entity.BankAccountSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface BankAccountSqlMapper {
    BankAccount from(BankAccountSql entity);
    BankAccountSql to(BankAccount entity);
}
