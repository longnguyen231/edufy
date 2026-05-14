package com.vn.edufy.business.dto.session;

import com.vn.edufy.common.enums.session.Status;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
public class SessionFilterDTO {
    @Size(max = 128, message = "Tên buổi học không được vượt quá 128 ký tự")
    private String name;
    private Status status;
    @Size(max = 36, message = "Mã môn học không được vượt quá 36 ký tự")
    private String subjectId;
    private LocalDate startDate;
    private LocalDate endDate;
    private LocalTime startHour;
    private LocalTime endHour;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
}
