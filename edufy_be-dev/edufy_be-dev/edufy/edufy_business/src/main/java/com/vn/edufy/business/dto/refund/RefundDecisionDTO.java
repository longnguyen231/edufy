package com.vn.edufy.business.dto.refund;

import com.vn.edufy.common.enums.refund.Status;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class RefundDecisionDTO {
    private Status status;
    private String reason;
    List<String> images;
}
