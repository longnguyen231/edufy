package com.vn.edufy.business.dto.payroll;

import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
public class PayrollPaymentInfoDTO {
    private String accountName;
    private String accountNumber;
    private String bankName;
    private String bankBin;
    private String shortName;
    private String logo;
    private BigDecimal totalAmount;
    private QrCodeDTO qrCode;
}
