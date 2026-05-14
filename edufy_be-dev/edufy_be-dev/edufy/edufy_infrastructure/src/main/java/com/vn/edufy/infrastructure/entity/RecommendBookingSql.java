package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "recommend_bookings")
public class RecommendBookingSql extends BaseEntity {
    @Size(max = 36)
    @NotNull
    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    @Size(max = 32)
    @NotNull
    @Column(name = "variant", nullable = false, length = 32)
    private String variant;

    @Size(max = 512)
    @NotNull
    @Column(name = "campaign_arn", nullable = false, length = 512)
    private String campaignArn;

    @Size(max = 128)
    @NotNull
    @Column(name = "recommendation_id", nullable = false, length = 128)
    private String recommendationId;

    @Size(max = 36)
    @NotNull
    @Column(name = "item_id", nullable = false, length = 36)
    private String itemId;

    @Size(max = 36)
    @Column(name = "session_id", length = 36)
    private String sessionId;

    @Size(max = 36)
    @Column(name = "order_id", length = 36)
    private String orderId;
}
