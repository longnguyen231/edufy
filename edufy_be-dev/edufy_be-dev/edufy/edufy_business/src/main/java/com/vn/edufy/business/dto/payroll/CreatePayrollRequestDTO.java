package com.vn.edufy.business.dto.payroll;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreatePayrollRequestDTO {

    @Min(value = 1, message = "Tháng phải lớn hơn hoặc bằng 1")
    @Max(value = 12, message = "Tháng không được lớn hơn 12")
    private int month;

    @Min(value = 2000, message = "Năm phải lớn hơn hoặc bằng 2000")
    @Max(value = 2100, message = "Năm không được vượt quá 2100")
    private int year;

    @Size(max = 500, message = "Lý do không được vượt quá 500 ký tự")
    private String tutorReason;

    @NotBlank(message = "Tên ngân hàng không được để trống")
    private String bankName;

    @NotBlank(message = "Tên chủ tài khoản không được để trống")
    @Size(min = 2, max = 100, message = "Tên chủ tài khoản phải từ 2 đến 100 ký tự")
    @Pattern(
            regexp = "^[\\p{L} .'-]+$",
            message = "Tên chủ tài khoản chỉ được chứa chữ, khoảng trắng và các ký tự . ' -"
    )
    private String accountName;

    @NotBlank(message = "Số tài khoản không được để trống")
    @Pattern(regexp = "^[0-9]{6,20}$", message = "Số tài khoản chỉ được chứa số và dài từ 6 đến 20 ký tự")
    private String accountNumber;

    @NotBlank(message = "Mã ACQ ID không được để trống")
    private String acqId;

    @NotBlank(message = "Mã ngân hàng không được để trống")
    @Size(min = 2, max = 20, message = "Mã ngân hàng phải từ 2 đến 20 ký tự")
    @Pattern(
            regexp = "^[A-Za-z0-9]+$",
            message = "Mã ngân hàng chỉ được chứa chữ cái và số, không có khoảng trắng"
    )
    private String shortName;

    @NotBlank(message = "Logo ngân hàng không được để trống")
    private String logo;
}
