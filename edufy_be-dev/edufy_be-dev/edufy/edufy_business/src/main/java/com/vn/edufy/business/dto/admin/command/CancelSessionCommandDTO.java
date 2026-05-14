package com.vn.edufy.business.dto.admin.command;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CancelSessionCommandDTO {
    private String sessionId;
    private String cancelledByType; // ADMIN/STUDENT/TUTOR
    private String cancelledById;
    private String reason;
}
