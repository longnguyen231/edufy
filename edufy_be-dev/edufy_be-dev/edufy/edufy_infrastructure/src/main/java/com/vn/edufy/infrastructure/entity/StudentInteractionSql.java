package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

@Getter
@Setter
@Entity
@Table(name = "student_interactions")
public class StudentInteractionSql extends BaseEntity {
    @Column(name = "user_id", nullable = false, length = 64)
    private String userId;

    @Column(name = "item_id", nullable = false, length = 64)
    private String itemId;

    @Column(name = "event_type", nullable = false, length = 32)
    private String eventType;

    @Column(name = "event_time", nullable = false)
    private Instant eventTime;

    @Column(name = "session_id", length = 64)
    private String sessionId;

    @Column(name = "event_value", precision = 10, scale = 4)
    private BigDecimal eventValue;

    @Column(name = "source", nullable = false, length = 32)
    private String source;

    @Column(name = "metadata")
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> metadata;

}