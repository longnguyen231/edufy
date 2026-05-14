package com.vn.edufy.business.dto.admin.revenue;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SessionRevenueRowDTO {
    private String sessionId;
    private String sessionName;
    private LocalDate date;
    private LocalTime startHour;
    private LocalTime endHour;
    private String tutorId;
    private String tutorName;
    private String studentId;
    private String studentName;
    private BigDecimal price;
    private String status;
    private String orderStatus;
    private String paymentStatus;
}
