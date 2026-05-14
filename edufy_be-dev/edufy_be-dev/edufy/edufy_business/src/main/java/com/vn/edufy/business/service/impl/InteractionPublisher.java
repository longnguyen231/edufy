package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.domain.StudentInteraction;
import com.vn.edufy.business.dto.aws.UserEvent;
import com.vn.edufy.business.repository.PersonalizeEventProducerRepository;
import com.vn.edufy.business.repository.StudentInteractionRepository;
import com.vn.edufy.common.enums.aws.UserEventType;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;

@Component
@RequiredArgsConstructor
public class InteractionPublisher {
    private static final String INTERACTION_SOURCE_APP = "web";

    private final PersonalizeEventProducerRepository personalizeEventProducerRepository;
    private final StudentInteractionRepository studentInteractionRepository;

    public void publish(String studentId, String tutorId, String sessionId, UserEventType type, BigDecimal value) {
        Instant now = Instant.now();
        UserEvent event = new UserEvent();
        event.setUserId(studentId);
        event.setItemId(tutorId);
        event.setEventType(type);
        event.setEventValue(value);
        event.setSessionId(sessionId);
        event.setTimestamp(now);
        personalizeEventProducerRepository.publishUserEvent(event);

        StudentInteraction interaction = StudentInteraction.builder()
                .userId(studentId)
                .itemId(tutorId)
                .eventType(type)
                .eventTime(now)
                .eventValue(value)
                .sessionId(sessionId)
                .source(INTERACTION_SOURCE_APP)
                .build();
        studentInteractionRepository.save(interaction);
    }
}
