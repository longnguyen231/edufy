package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.FeedbackSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface FeedbackRepositorySql extends JpaRepository<FeedbackSql, String>, JpaSpecificationExecutor<FeedbackSql> {
    @Modifying
    @Query("UPDATE FeedbackSql fb SET fb.isDeleted = true WHERE fb.id = :feedbackId")
    void softDeleteById(String feedbackId);

    Optional<FeedbackSql> findBySessionIdAndIsDeletedFalse(String sessionId);

    boolean existsBySessionIdAndIsDeletedFalse(String sessionId);
}
