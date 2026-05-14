package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.BankAccount;
import com.vn.edufy.business.repository.BankAccountRepository;
import com.vn.edufy.common.enums.bank.EntityType;
import com.vn.edufy.infrastructure.jpa.BankAccountRepositorySql;
import com.vn.edufy.infrastructure.mapper.BankAccountSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class BankAccountRepositoryImpl implements BankAccountRepository {

    private final BankAccountRepositorySql bankAccountRepositorySql;
    private final BankAccountSqlMapper bankAccountSqlMapper;

    @Override
    public Optional<BankAccount> findFirstByEntityId(String entityId, EntityType entityType) {
        return bankAccountRepositorySql.findFirstByEntityIdAndEntityTypeAndIsDeletedFalseOrderByCreatedDateDesc(entityId, entityType)
                .map(bankAccountSqlMapper::from);
    }

    @Override
    public void save(BankAccount bankAccount) {
        bankAccountRepositorySql.save(bankAccountSqlMapper.to(bankAccount));
    }
}
