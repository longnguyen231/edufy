package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.admin.AdminStatusChange;
import com.vn.edufy.business.domain.event.TutorStatusChangedEvent;
import com.vn.edufy.business.port.NotificationEmailPort;
import com.vn.edufy.common.enums.tutor.Status;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class TutorStatusChangeNotifier {
    private final Optional<NotificationEmailPort> notificationEmailPort;

    public void notifyStatusChange(Tutor tutor, Status previousStatus, Status newStatus, String reason) {
        if (notificationEmailPort.isEmpty() || tutor == null || newStatus == null) {
            return;
        }
        AdminStatusChange statusChange = AdminStatusChange.builder()
                .changedBy("SYSTEM")
                .previousStatus(previousStatus != null ? previousStatus.name() : null)
                .newStatus(newStatus.name())
                .changedAt(Instant.now())
                .reason(reason)
                .build();
        TutorStatusChangedEvent event = TutorStatusChangedEvent.builder()
                .tutorId(tutor.getId())
                .statusChange(statusChange)
                .build();
        notificationEmailPort.ifPresent(port -> port.sendStatusChangeEmail(event));
    }
}
