package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.aws.UserEventType;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class StudentInteraction extends BaseModel {
    private String userId;
    private String itemId;
    private UserEventType eventType;
    private Instant eventTime;
    private String sessionId;
    private BigDecimal eventValue;
    private String source;
    private Map<String, Object> metadata;
}
