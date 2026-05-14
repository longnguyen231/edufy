package com.vn.edufy.business.dto.payroll;

import com.vn.edufy.common.enums.payroll.PayrollStatus;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class PayrollRequestFilterDTO {
    private String bankName;
    private String accountName;
    private String accountNumber;
    private BigDecimal minAmount;
    private BigDecimal maxAmount;
    private PayrollStatus status;
    private Integer month;
    private Integer year;
}
