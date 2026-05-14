package com.vn.edufy.business.port;

import com.vn.edufy.business.domain.event.StudentProfileUpdatedEvent;
import com.vn.edufy.business.domain.event.StudentStatusChangedEvent;
import com.vn.edufy.business.domain.event.TutorProfileUpdatedEvent;
import com.vn.edufy.business.domain.event.TutorStatusChangedEvent;

public interface NotificationEmailPort {
    void sendStatusChangeEmail(TutorStatusChangedEvent event);

    void sendStatusChangeEmail(StudentStatusChangedEvent event);

    void sendProfileUpdateEmail(TutorProfileUpdatedEvent event);

    void sendProfileUpdateEmail(StudentProfileUpdatedEvent event);

    void sendMail(String to, String subject, String body);
}
