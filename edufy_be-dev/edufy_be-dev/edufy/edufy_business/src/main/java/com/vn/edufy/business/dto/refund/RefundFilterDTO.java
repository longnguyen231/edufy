package com.vn.edufy.business.dto.refund;

import com.vn.edufy.common.enums.refund.Status;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class RefundFilterDTO {
    private String bankName;
    private String accountName;
    private String accountNumber;
    private BigDecimal minAmount;
    private BigDecimal maxAmount;
    private Status status;
}
