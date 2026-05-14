package com.vn.edufy.business.dto.session;


import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
public class CreateSessionDTO {
    private String name;
    private LocalDate date;
    private LocalTime startHour;
    private LocalTime endHour;
    private BigDecimal price;
    private String subjectId;
    private String accountId;
}
