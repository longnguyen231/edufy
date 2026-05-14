package com.vn.edufy.business.repository.admin.model;

import com.vn.edufy.business.dto.admin.AdminSessionSummaryDTO;
import com.vn.edufy.business.dto.admin.OrderItemAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.RefundAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminOrderDetailReadModel {
    private String id;
    private String studentId;
    private String studentName;
    private BigDecimal totalAmount;
    private String status;
    private String paymentStatus;
    private List<AdminSessionSummaryDTO> sessions;
    private List<OrderItemAdminSummaryDTO> orderItems;
    private List<TransactionAdminSummaryDTO> transactions;
    private List<RefundAdminSummaryDTO> refunds;
    private LocalDateTime createdDate;
    private LocalDateTime lastModifiedDate;
}
