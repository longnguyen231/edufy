package com.vn.edufy.application.dto.admin.command;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminOrderReconcileCommandDTO {
    private String orderId;
    private String adminId;
    private String action;
    private String transactionCode;
    private List<String> orderItemIds;
    private String memo;
}
