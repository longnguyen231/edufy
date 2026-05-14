package com.vn.edufy.business.dto.bank;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class BankAccountDTO {

    @NotBlank(message = "Tên ngân hàng không được để trống")
    @Size(max = 255, message = "Tên ngân hàng không được vượt quá 255 ký tự")
    private String bankName;

    @NotBlank(message = "Tên chủ tài khoản không được để trống")
    @Size(min = 2, max = 100, message = "Tên chủ tài khoản phải từ 2 đến 100 ký tự")
    @Pattern(
            regexp = "^[\\p{L} .'-]+$",
            message = "Tên chủ tài khoản chỉ được chứa chữ, khoảng trắng và các ký tự . ' -"
    )
    private String accountName;

    @NotBlank(message = "Số tài khoản không được để trống")
    @Pattern(
            regexp = "^[0-9]{6,20}$",
            message = "Số tài khoản chỉ được chứa số và có độ dài từ 6 đến 20 ký tự"
    )
    private String accountNumber;

    @NotBlank(message = "Bank BIN không được để trống")
    @Pattern(
            regexp = "^[0-9]{6,10}$",
            message = "Bank BIN chỉ được chứa số và có độ dài từ 6 đến 10 ký tự"
    )
    private String bankBin;

    @NotBlank(message = "Mã ngân hàng không được để trống")
    @Size(min = 2, max = 20, message = "Mã ngân hàng phải từ 2 đến 20 ký tự")
    @Pattern(
            regexp = "^[A-Za-z0-9]+$",
            message = "Mã ngân hàng chỉ được chứa chữ cái và số, không có khoảng trắng"
    )
    private String shortName;

    @Pattern(
            regexp = "^(https?://.+)?$",
            message = "Logo phải là một URL hợp lệ bắt đầu bằng http hoặc https"
    )
    private String logo;
}
