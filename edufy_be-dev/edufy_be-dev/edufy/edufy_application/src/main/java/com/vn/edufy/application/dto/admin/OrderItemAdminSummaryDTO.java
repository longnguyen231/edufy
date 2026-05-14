package com.vn.edufy.application.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderItemAdminSummaryDTO {
    private String id;
    private String orderId;
    private String sessionId;
    private String sessionName;
    private LocalDate sessionDate;
    private LocalTime sessionStartHour;
    private LocalTime sessionEndHour;
    private BigDecimal price;
    private String status;
    private LocalDateTime createdDate;
}
