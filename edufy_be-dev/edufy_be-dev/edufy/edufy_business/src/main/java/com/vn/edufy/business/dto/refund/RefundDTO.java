package com.vn.edufy.business.dto.refund;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RefundDTO {
    private String sessionId;
    private String bankName;
    private String accountName;
    private String accountNumber;
    private String reason;
    private String acqId;
    private String shortName;
    private String logo;
}
