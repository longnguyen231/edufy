package com.vn.edufy.business.dto.session;

import com.vn.edufy.business.dto.student.StudentDTO;
import com.vn.edufy.common.enums.session.Status;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
public class SessionStudentDTO {
    private String name;
    private LocalDate date;
    private LocalTime startHour;
    private LocalTime endHour;
    private Status status;
    private String bankName;
    private BigDecimal price;
    private String transactionCode;
    private String subjectName;
    private StudentDTO student;
}
