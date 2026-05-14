package com.vn.edufy.business.service.handler;

import com.vn.edufy.business.domain.event.TutorProfileUpdatedEvent;
import com.vn.edufy.business.domain.event.TutorStatusChangedEvent;
import com.vn.edufy.business.port.NotificationEmailPort;
import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
public class TutorDomainEventHandler {

    private final NotificationEmailPort notificationEmailPort;

    public void publish(Object event) {
        if (event instanceof TutorStatusChangedEvent statusChangedEvent) {
            notificationEmailPort.sendStatusChangeEmail(statusChangedEvent);
        } else if (event instanceof TutorProfileUpdatedEvent profileUpdatedEvent) {
            notificationEmailPort.sendProfileUpdateEmail(profileUpdatedEvent);
        }
    }
}
