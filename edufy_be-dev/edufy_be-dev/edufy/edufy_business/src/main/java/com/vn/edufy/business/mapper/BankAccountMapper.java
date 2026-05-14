package com.vn.edufy.business.mapper;

import com.vn.edufy.business.domain.BankAccount;
import com.vn.edufy.business.dto.bank.BankAccountDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface BankAccountMapper {
    BankAccountDTO from(BankAccount bankAccount);
}
