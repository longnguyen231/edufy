package com.vn.edufy.application.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import com.vn.edufy.application.dto.attachment.AttachmentResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSessionDetailDTO {
    private String id;
    private String name;
    private TutorProfileDTO tutor;
    private StudentProfileDTO student;
    private String subjectId;
    private String subjectName;
    private LocalDate date;
    private LocalTime startHour;
    private LocalTime endHour;
    private BigDecimal price;
    private String status;
    private String paymentStatus;
    private String orderId;
    private String orderStatus;
    private String orderItemStatus;
    private String transactionStatus;
    private List<OrderItemAdminSummaryDTO> orderItems;
    private List<TransactionAdminSummaryDTO> transactions;
    private List<RefundAdminSummaryDTO> refunds;
    private List<AdminSessionNoteDTO> notes;
    private List<SessionTimelineEventDTO> timeline;
    private List<String> allowedActions;
    private List<AttachmentResponse> attachments;
    private AdminAuditDTO lastAudit;
    private LocalDateTime createdDate;
    private LocalDateTime lastModifiedDate;
}
