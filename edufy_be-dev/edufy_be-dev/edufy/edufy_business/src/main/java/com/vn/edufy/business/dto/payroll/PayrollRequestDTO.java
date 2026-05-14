package com.vn.edufy.business.dto.payroll;

import com.vn.edufy.common.enums.payroll.PayrollStatus;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class PayrollRequestDTO {
    private String id;
    private Integer month;
    private Integer year;
    private String bankName;
    private String accountName;
    private String accountNumber;
    private String bankBin;
    private String shortName;
    private String logo;
    private BigDecimal totalAmount;
    private PayrollStatus status;
    private String tutorReason;
    private String adminReason;
}
