package com.vn.edufy.business.dto.payroll;

import com.vn.edufy.common.enums.session.Status;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
@Builder
public class PayrollSessionDTO {
    private String id;
    private String name;
    private LocalDate date;
    private LocalTime startHour;
    private LocalTime endHour;
    private BigDecimal price;
    private Status status;
    private TutorInfo tutor;

    @Getter
    @Setter
    @Builder
    public static class TutorInfo {
        private String id;
        private String username;
        private String avatar;
    }
}
