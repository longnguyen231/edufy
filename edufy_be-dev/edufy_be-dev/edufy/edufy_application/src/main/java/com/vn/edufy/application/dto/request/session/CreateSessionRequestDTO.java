package com.vn.edufy.application.dto.request.session;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
public class CreateSessionRequestDTO {

    @NotBlank(message = "Tên buổi học không được để trống")
    @Size(min = 2, max = 255, message = "Tên buổi học phải từ 2 đến 255 ký tự")
    private String name;

    @NotNull(message = "Ngày học không được để trống")
    private LocalDate date;

    @NotNull(message = "Giờ bắt đầu không được để trống")
    private LocalTime startHour;

    @NotNull(message = "Giờ kết thúc không được để trống")
    private LocalTime endHour;

    @NotNull(message = "Giá buổi học không được để trống")
    @DecimalMin(value = "50000", message = "Giá buổi học phải ít nhất 50.000")
    private BigDecimal price;

    @NotBlank(message = "Môn học (subjectId) không được để trống")
    @Size(max = 100, message = "SubjectId không được vượt quá 100 ký tự")
    private String subjectId;

    @NotBlank(message = "AccountId không được để trống")
    @Size(max = 100, message = "AccountId không được vượt quá 100 ký tự")
    private String accountId;
}
