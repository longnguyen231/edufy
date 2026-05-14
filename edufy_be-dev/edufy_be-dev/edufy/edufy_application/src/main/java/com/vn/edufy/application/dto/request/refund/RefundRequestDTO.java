package com.vn.edufy.application.dto.request.refund;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RefundRequestDTO {

    @NotBlank(message = "Lịch học không được để trống")
    private String sessionId;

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

    private String reason;

    @NotBlank(message = "Mã ACQ ID không được để trống")
    private String acqId;

    @NotBlank(message = "Logo ngân hàng không được để trống")
    private String logo;

    @NotBlank(message = "Mã ngân hàng không được để trống")
    @Size(min = 2, max = 20, message = "Mã ngân hàng phải từ 2 đến 20 ký tự")
    @Pattern(
            regexp = "^[A-Za-z0-9]+$",
            message = "Mã ngân hàng chỉ được chứa chữ cái và số, không có khoảng trắng"
    )
    private String shortName;
}
