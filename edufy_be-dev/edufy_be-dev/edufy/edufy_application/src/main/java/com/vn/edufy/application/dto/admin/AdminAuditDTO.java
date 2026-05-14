package com.vn.edufy.application.dto.admin;

import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminAuditDTO {
    private String id;
    private String adminId;
    private String entityType;
    private String entityId;
    private String action;
    private String beforeData;
    private String afterData;
    private LocalDateTime createdAt;
}
