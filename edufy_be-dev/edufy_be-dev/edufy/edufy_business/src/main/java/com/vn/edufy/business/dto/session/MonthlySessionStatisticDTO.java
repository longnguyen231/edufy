package com.vn.edufy.business.dto.session;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MonthlySessionStatisticDTO {
    private int month;
    private int year;
    private long totalSessions;
    private BigDecimal totalAmount;
}
