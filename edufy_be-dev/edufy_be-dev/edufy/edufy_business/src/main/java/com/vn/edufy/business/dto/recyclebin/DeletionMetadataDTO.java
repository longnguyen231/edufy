package com.vn.edufy.business.dto.recyclebin;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class DeletionMetadataDTO {
    private String entityType;
    private String entityId;
    private String module;
    private String reason;
    private String deletedBy;
    private String tenantId;
}
