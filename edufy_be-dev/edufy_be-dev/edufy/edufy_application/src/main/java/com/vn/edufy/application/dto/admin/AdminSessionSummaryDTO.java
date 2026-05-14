package com.vn.edufy.application.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSessionSummaryDTO {
    private String id;
    private String name;
    private String tutorId;
    private String tutorName;
    private String studentId;
    private String studentName;
    private String subjectId;
    private String subjectName;
    private LocalDate date;
    private LocalTime startHour;
    private LocalTime endHour;
    private BigDecimal price;
    private String status;
    private String paymentStatus;
    private String orderId;
    private String orderStatus;
    private String orderItemStatus;
    private String transactionStatus;
    private LocalDateTime createdDate;
    private LocalDateTime lastModifiedDate;
    private List<String> allowedActions;
}
