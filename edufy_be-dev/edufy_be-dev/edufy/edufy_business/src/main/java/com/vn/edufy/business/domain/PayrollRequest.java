package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.payroll.PayrollStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class PayrollRequest extends BaseModel {
    private String tutorId;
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
