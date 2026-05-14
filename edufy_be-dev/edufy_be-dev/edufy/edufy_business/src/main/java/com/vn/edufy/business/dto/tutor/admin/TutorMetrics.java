package com.vn.edufy.business.dto.tutor.admin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TutorMetrics {
    private long totalSessions;
    private long completedSessions;
    private long upcomingSessions;
    private long cancelledSessions;
    private double cancellationRate;
    private long totalStudents;
    private long favouriteCount;
    private BigDecimal totalRevenue;
    private BigDecimal refundedAmount;
    private BigDecimal averageSessionPrice;
}
