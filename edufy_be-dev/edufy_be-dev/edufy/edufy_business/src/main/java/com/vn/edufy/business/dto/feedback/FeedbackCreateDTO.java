package com.vn.edufy.business.dto.feedback;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeedbackCreateDTO {
    private BigDecimal star;
    private String studentAccId;
    private String content;
}
