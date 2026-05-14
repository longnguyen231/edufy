package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.transaction.EntityType;
import com.vn.edufy.common.enums.transaction.Status;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@SuperBuilder
@AllArgsConstructor
@NoArgsConstructor
public class Transaction extends BaseModel {
    private String message;
    private String entityId;
    private EntityType entityType;
    private String transactionCode;
    private BigDecimal amount;
    private Status status = Status.PENDING;
    private Instant expiresAt;
}
