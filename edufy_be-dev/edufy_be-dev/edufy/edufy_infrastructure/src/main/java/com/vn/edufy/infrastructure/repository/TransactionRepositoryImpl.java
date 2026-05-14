package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.repository.TransactionRepository;
import com.vn.edufy.common.enums.transaction.EntityType;
import com.vn.edufy.common.enums.transaction.Status;
import com.vn.edufy.infrastructure.entity.TransactionSql;
import com.vn.edufy.infrastructure.jpa.TransactionRepositorySql;
import com.vn.edufy.infrastructure.mapper.TransactionSqlMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;


import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
@RequiredArgsConstructor
@Slf4j
public class TransactionRepositoryImpl implements TransactionRepository {
    private final TransactionRepositorySql transactionRepositorySql;
    private final TransactionSqlMapper transactionSqlMapper;

    @Override
    public Optional<Transaction> getTransactionByTransactionCode(String transactionCode) {
        return transactionRepositorySql.getTransactionSqlByTransactionCode(transactionCode)
                .map(transactionSqlMapper::from);
    }

    @Override
    public Transaction save(Transaction transaction) {
        var transactionSql = transactionSqlMapper.to(transaction);
        var savedTransactionSql = transactionRepositorySql.save(transactionSql);
        return transactionSqlMapper.from(savedTransactionSql);
    }

    @Override
    public Optional<Transaction> findPendingTransactionByTutorSubscriptionId(String tutorSubscriptionId) {
        return transactionRepositorySql.findPendingTransactionSqlByTutorSubscriptionId(tutorSubscriptionId)
                .map(transactionSqlMapper::from);
    }

    @Override
    public Optional<Transaction> getTransactionById(String transactionId) {
        return transactionRepositorySql.findById(transactionId).map(transactionSqlMapper::from);
    }

    @Override
    public Optional<Transaction> getTransactionForUpdateByTransactionCode(String transactionCode) {
        return transactionRepositorySql.getTransactionSqlByTransactionCodeForUpdate(transactionCode)
                .map(transactionSqlMapper::from);
    }

    @Override
    public Optional<Transaction> getTransactionForUpdateById(String transactionId) {
        return transactionRepositorySql.getTransactionSqlByIdForUpdate(transactionId)
                .map(transactionSqlMapper::from);
    }

    @Override
    public List<Transaction> findByStatusAndExpiresAtBefore(Status status, Instant now) {
        return transactionRepositorySql.findByStatusAndExpiresAtBefore(status, now)
                .stream().map(transactionSqlMapper::from).toList();
    }

    @Override
    public void updateStatusByIds(Set<String> ids, Status status) {
        transactionRepositorySql.updateStatusByIds(ids, status);
    }

    @Override
    public boolean existsPendingBookingForStudent(String studentId) {
        return transactionRepositorySql.existsPendingBookingForStudent(studentId);
    }

    @Override
    public List<Transaction> findByEntityId(String entityId, EntityType entityType) {
        return transactionRepositorySql.findByEntityIdAndEntityType(entityId, entityType)
                .stream().map(transactionSqlMapper::from).toList();
    }

    @Override
    public void saveAll(List<Transaction> transactions) {
        List<TransactionSql> entities = transactions.stream()
                        .map(transactionSqlMapper::to).toList();
        transactionRepositorySql.saveAll(entities);
    }
}
