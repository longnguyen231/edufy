package com.vn.edufy.business.dto.session;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
public class SessionTutorFilterDTO {
    private String name;
    private String subjectId;
    private LocalDate startDate;
    private LocalDate endDate;
    private LocalTime startHour;
    private LocalTime endHour;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
}
