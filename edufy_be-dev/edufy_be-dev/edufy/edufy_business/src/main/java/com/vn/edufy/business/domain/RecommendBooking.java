package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

@Getter
@Setter
@SuperBuilder
@AllArgsConstructor
@NoArgsConstructor
public class RecommendBooking extends BaseModel {
    private String userId;
    private String variant;
    private String campaignArn;
    private String recommendationId;
    private String itemId;
    private String sessionId;
    private String orderId;
}
