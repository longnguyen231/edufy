package com.vn.edufy.application.dto.admin.command;

import java.util.Map;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSessionStatusUpdateCommandDTO {
    private String sessionId;
    private String orderId;
    private String adminId;
    @NotBlank
    private String targetStatus;
    private String reason;
    private boolean notifyParties;
    private Map<String, Object> metadata;
}
