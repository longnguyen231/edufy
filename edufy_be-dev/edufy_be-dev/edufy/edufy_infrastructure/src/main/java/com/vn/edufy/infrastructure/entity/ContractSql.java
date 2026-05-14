package com.vn.edufy.infrastructure.entity;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity @Table(name="contract")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ContractSql {
    @Id @Column(length=36) private String id;
    @Column(name="admin_id") private String adminId;
    @Column(name="tutor_id") private String tutorId;
    @Column(name="contract_template_id") private String contractTemplateId;
    @Column(name="title") private String title;
    @Column(name="code") private String code;
    @Column(name="contract_type") private String contractType;
    @Column(name="counterparty_id") private String counterpartyId;
    @Column(name="start_date") private LocalDateTime startDate;
    @Column(name="end_date") private LocalDateTime endDate;
    @Column(name="effective_date") private LocalDateTime effectiveDate;
    @Column(name="expires_at") private LocalDateTime expiresAt;
    @Column(name="contract_rate", precision=12, scale=2) private BigDecimal contractRate;
    @Column(name="payment_term") private String paymentTerm;
    @Column(name="payment_account") private String paymentAccount;
    @Column(name="contract_status") private String contractStatus;
    @Column(name="previous_status") private String previousStatus;
    @Column(name="termination_reason", columnDefinition="TEXT") private String terminationReason;
    @Column(columnDefinition="TEXT") private String term;
    @Column(name="signed_pdf_url") private String signedPdfUrl;
    @Column(name="latest_version_id") private String latestVersionId;
    @Column(name="admin_notes", columnDefinition="TEXT") private String adminNotes;
    @Column(name="sign_token") private String signToken;
    @Column(name="sign_token_expires_at") private LocalDateTime signTokenExpiresAt;
    @Column(name="submitted_at") private LocalDateTime submittedAt;
    @Column(name="approved_at") private LocalDateTime approvedAt;
    @Column(name="rejected_reason", columnDefinition="TEXT") private String rejectedReason;
    @Column(name="workflow_lock") private Boolean workflowLock;
    @Column(name="create_by") private String createBy;
    @Column(name="create_date") private LocalDateTime createDate;
    @Column(name="last_modified_by") private String lastModifiedBy;
    @Column(name="last_modified_date") private LocalDateTime lastModifiedDate;
    @Column(name = "is_deleted", nullable = false)
    @Builder.Default
    private Boolean isDeleted = Boolean.FALSE;
}
