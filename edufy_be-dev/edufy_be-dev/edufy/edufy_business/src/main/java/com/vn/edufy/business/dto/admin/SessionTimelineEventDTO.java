package com.vn.edufy.business.dto.admin;

import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SessionTimelineEventDTO {
    private String id;
    private String sessionId;
    private String type;
    private String triggeredByType;
    private String triggeredById;
    private String data;
    private LocalDateTime createdAt;
}
