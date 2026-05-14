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
@Table(name = "recommend_impressions")
public class RecommendImpressionSql extends BaseEntity {
    @Size(max = 36)
    @NotNull
    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    @Size(max = 16)
    @NotNull
    @Column(name = "variant", nullable = false, length = 16)
    private String variant;

    @Size(max = 255)
    @NotNull
    @Column(name = "campaign_arn", nullable = false)
    private String campaignArn;

    @Size(max = 128)
    @Column(name = "recommendation_id", length = 128)
    private String recommendationId;

    @NotNull
    @Column(name = "item_ids", nullable = false)
    private String itemIds;
}
