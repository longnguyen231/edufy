package com.vn.edufy.business.service.handler;

import com.vn.edufy.business.domain.event.StudentProfileUpdatedEvent;
import com.vn.edufy.business.domain.event.StudentStatusChangedEvent;
import com.vn.edufy.business.port.NotificationEmailPort;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@RequiredArgsConstructor
@Slf4j
public class StudentDomainEventHandler {

    private final NotificationEmailPort notificationEmailPort;

    public void publish(Object event) {
        try {
            if (event instanceof StudentStatusChangedEvent statusChangedEvent) {
                notificationEmailPort.sendStatusChangeEmail(statusChangedEvent);
            } else if (event instanceof StudentProfileUpdatedEvent profileUpdatedEvent) {
                notificationEmailPort.sendProfileUpdateEmail(profileUpdatedEvent);
            }
        } catch (Exception ex) {
            log.error("Failed to process student domain event {}", event, ex);
        }
    }
}
