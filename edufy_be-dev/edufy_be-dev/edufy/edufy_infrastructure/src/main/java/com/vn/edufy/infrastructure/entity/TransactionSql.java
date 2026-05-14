package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.transaction.EntityType;
import com.vn.edufy.common.enums.transaction.Status;
import jakarta.persistence.*;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@Entity
@Table(name = "transactions")
public class TransactionSql extends BaseEntity {
    @Lob
    @Column(name = "message")
    private String message;

    @Column(name = "entity_id")
    private String entityId;

    @Enumerated(EnumType.STRING)
    @Column(name = "entity_type")
    private EntityType entityType;

    @Size(max = 250)
    @Column(name = "transaction_code")
    private String transactionCode;

    @Column(name = "amount")
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private Status status;

    @Column(name = "expires_at")
    private Instant expiresAt;
}