package com.vn.edufy.business.dto.admin.command;

import java.util.Map;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SessionStatusUpdateDomainCommandDTO {
    private String sessionId;
    private String targetStatus;
    private String reason;
    private String adminId;
    private Map<String, Object> metadata;
}
