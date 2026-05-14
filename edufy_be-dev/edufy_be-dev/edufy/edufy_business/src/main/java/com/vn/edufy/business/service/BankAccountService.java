package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.bank.BankAccountDTO;

public interface BankAccountService {
    BankAccountDTO getMyBankAccount();
    void save(BankAccountDTO bankAccountDTO);
}
