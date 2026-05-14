package com.vn.edufy.business.dto.recyclebin;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class RecycleBinFilterDTO {
    private String entityType;
    private String deletedBy;
    private Instant deletedFrom;
    private Instant deletedTo;
    private String module;
    private String keyword;
    private String tenantId;
}
