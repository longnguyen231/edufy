package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.session.Status;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Session extends BaseModel {
    private String name;
    private LocalDate date;
    private LocalTime startHour;
    private LocalTime endHour;
    private Status status;
    private BigDecimal price;
    private String subjectId;
    private String tutorId;
    private boolean confirm;
}
