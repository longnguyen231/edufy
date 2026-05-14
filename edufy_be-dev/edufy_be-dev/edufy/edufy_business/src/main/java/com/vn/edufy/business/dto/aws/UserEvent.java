package com.vn.edufy.business.dto.aws;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.vn.edufy.common.enums.aws.UserEventType;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class UserEvent {
    private String userId;
    private String itemId;
    private UserEventType eventType;
    private Instant timestamp;
    private BigDecimal eventValue;
    private String sessionId;
}
