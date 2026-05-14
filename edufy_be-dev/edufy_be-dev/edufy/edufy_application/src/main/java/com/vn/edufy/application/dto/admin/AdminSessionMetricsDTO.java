package com.vn.edufy.application.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSessionMetricsDTO {
    private long totalSessions;
    private long upcomingSessions;
    private long completedSessions;
    private long cancelledSessions;
    private long tutorPayoutPending;
    private long confirmedSessions;
    private long unconfirmedSessions;
    private java.math.BigDecimal revenueThisWeek;
    private java.math.BigDecimal revenueThisMonth;
    private java.math.BigDecimal revenueThisQuarter;
}
