package com.vn.edufy.business.dto.feedback;

import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FeedbackDTO {
    private String id;
    private Instant createdDate;
    private String studentAccId;
    private String studentUsername;
    private String avatarUrl;
    private BigDecimal star;
    private String content;
}
