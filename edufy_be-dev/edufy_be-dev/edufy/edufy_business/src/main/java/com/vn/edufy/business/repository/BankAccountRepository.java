package com.vn.edufy.business.repository;



import com.vn.edufy.business.domain.BankAccount;
import com.vn.edufy.common.enums.bank.EntityType;

import java.util.Optional;


public interface BankAccountRepository {
    Optional<BankAccount> findFirstByEntityId(String entityId, EntityType entityType);
    void save(BankAccount tutorBankAccount);
}
