package com.vn.edufy.infrastructure.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "contract_version")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractVersionSql {
    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "contract_id", nullable = false, length = 36)
    private String contractId;

    @Column(name = "version_no", nullable = false)
    private Integer versionNo;

    @Column(name = "content_html", columnDefinition = "LONGTEXT")
    private String contentHtml;

    @Column(name = "content_pdf_url", length = 500)
    private String contentPdfUrl;

    @Column(name = "locked_at")
    private LocalDateTime lockedAt;

    @Column(name = "locked_by", length = 36)
    private String lockedBy;

    @Column(name = "checksum", length = 64)
    private String checksum;

    @Column(name = "is_locked")
    private Boolean locked;

    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
