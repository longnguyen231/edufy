package com.vn.edufy.business.dto.tutor;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TutorFilterDTO {
    private String name;
    private String subjectId;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    private LocalDate date;
    private LocalTime startHour;
    private LocalTime endHour;
}
