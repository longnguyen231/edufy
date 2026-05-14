package com.vn.edufy.business.port;

import com.vn.edufy.common.enums.session.Status;
import java.time.Instant;

public interface SessionTimelineRepository {
    void saveStatusChange(String sessionId,
                          Status fromStatus,
                          Status toStatus,
                          String reason,
                          String triggeredBy,
                          Instant createdAt);
}
