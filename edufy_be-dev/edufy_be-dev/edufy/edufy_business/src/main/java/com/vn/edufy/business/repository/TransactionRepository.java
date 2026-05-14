package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.common.enums.transaction.EntityType;
import com.vn.edufy.common.enums.transaction.Status;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface TransactionRepository {
    Optional<Transaction> getTransactionByTransactionCode(String transactionCode);

    Transaction save(Transaction transaction);

    Optional<Transaction> findPendingTransactionByTutorSubscriptionId(String tutorSubscriptionId);

    Optional<Transaction> getTransactionById(String transactionId);

    Optional<Transaction> getTransactionForUpdateByTransactionCode(String transactionCode);

    Optional<Transaction> getTransactionForUpdateById(String transactionId);

    List<Transaction> findByStatusAndExpiresAtBefore(Status status, Instant now);

    void updateStatusByIds(Set<String> ids, Status status);

    boolean existsPendingBookingForStudent(String studentId);

    List<Transaction> findByEntityId(String entityId, EntityType entityType);

    void saveAll(List<Transaction> transactions);
}
