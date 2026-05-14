package com.vn.edufy.business.dto.refund;

import com.vn.edufy.common.enums.refund.Status;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RefundListDTO {
    private String id;
    private String sessionId;
    private String studentName;
    private String bankName;
    private String accountName;
    private String accountNumber;
    private BigDecimal amount;
    private String reason;
    private Status status;
    private String shortName;
    private String logo;
    private String reply;
}
