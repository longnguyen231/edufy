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
public class AdminOrderSummaryDTO {
    private String id;
    private String studentId;
    private String studentName;
    private BigDecimal totalAmount;
    private String status;
    private String paymentStatus;
    private int sessionCount;
    private LocalDateTime createdDate;
    private LocalDateTime lastModifiedDate;
}
