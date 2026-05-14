package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.refund.Status;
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
public class Refund extends BaseModel {
    private String studentId;
    private String sessionId;
    private String orderItemId;
    private String bankName;
    private String accountName;
    private String accountNumber;
    private BigDecimal amount;
    private String reason;
    private Status status;
    private String bankBin;
    private String shortName;
    private String logo;
    private String reply;
}
