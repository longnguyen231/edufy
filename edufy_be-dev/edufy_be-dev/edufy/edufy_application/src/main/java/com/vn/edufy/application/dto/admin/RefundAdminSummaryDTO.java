package com.vn.edufy.application.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefundAdminSummaryDTO {
    private String id;
    private String orderItemId;
    private BigDecimal amount;
    private String status;
    private String reason;
    private LocalDateTime createdDate;
    private LocalDateTime completedDate;
}
