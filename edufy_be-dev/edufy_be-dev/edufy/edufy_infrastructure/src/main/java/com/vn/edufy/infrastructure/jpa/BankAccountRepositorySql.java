package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.bank.EntityType;
import com.vn.edufy.infrastructure.entity.BankAccountSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.Optional;

public interface BankAccountRepositorySql extends JpaRepository<BankAccountSql, String>,
        JpaSpecificationExecutor<BankAccountSql> {

    Optional<BankAccountSql>
    findFirstByEntityIdAndEntityTypeAndIsDeletedFalseOrderByCreatedDateDesc(
            String entityId,
            EntityType entityType
    );
}
