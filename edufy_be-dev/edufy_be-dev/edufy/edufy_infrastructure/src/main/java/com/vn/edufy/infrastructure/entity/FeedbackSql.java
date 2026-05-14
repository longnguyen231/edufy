package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Entity
@Table(name = "feedbacks")
public class FeedbackSql extends BaseEntity {
    @Column(name = "star", precision = 2, scale = 1)
    private BigDecimal star;
    @Column(name = "student_id")
    private String studentId;
    @Column(name = "tutor_id")
    private String tutorId;
    @Column(name = "session_id")
    private String sessionId;
    @Lob
    @Column(name = "content")
    private String content;
}
