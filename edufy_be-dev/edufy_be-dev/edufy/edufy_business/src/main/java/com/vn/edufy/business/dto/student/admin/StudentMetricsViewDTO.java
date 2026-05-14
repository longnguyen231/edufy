package com.vn.edufy.business.dto.student.admin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentMetricsViewDTO {
    private long totalSessions;
    private long completedSessions;
    private long upcomingSessions;
    private long cancelledSessions;
    private double cancellationRate;
    private long tutorsEngaged;
    private long favouriteTutors;
    private BigDecimal totalSpent;
    private BigDecimal refundedAmount;
    private BigDecimal averageSessionPrice;
    private LocalDate lastSessionDate;
}
