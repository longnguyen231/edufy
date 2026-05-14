package com.vn.edufy.business.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractVersion {
    private String id;
    private String contractId;
    private Integer versionNo;
    private String contentHtml;
    private String contentPdfUrl;
    private LocalDateTime lockedAt;
    private String lockedBy;
    private String checksum;
    private boolean locked;
    private LocalDateTime createdAt;
}
