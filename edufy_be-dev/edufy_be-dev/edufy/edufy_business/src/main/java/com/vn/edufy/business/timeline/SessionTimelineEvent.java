package com.vn.edufy.business.timeline;

import java.time.Instant;
import lombok.Data;

@Data
public class SessionTimelineEvent {
    private String id;
    private String sessionId;
    private String type;
    private String triggeredByType;
    private String triggeredById;
    private Instant createdAt;
    private String data;
}
