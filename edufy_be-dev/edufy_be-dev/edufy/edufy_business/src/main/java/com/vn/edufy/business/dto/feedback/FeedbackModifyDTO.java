package com.vn.edufy.business.dto.feedback;

import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class FeedbackModifyDTO {
    @NotNull(message = "Feedback ID must not be null")
    private String id;
    private BigDecimal star;
    private String studentAccId;
    private String content;
}
