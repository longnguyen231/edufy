package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.dto.aws.UserEvent;
import com.vn.edufy.business.repository.PersonalizeEventProducerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
@Slf4j
public class PersonalizeEventProducerRepositoryImpl implements PersonalizeEventProducerRepository {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Value("${app.kafka.personalize.topic:personalize-interactions}")
    private String personalizeTopic;

    @Override
    public void publishUserEvent(UserEvent userEvent) {
        if (userEvent == null) {
            return;
        }
        kafkaTemplate.send(personalizeTopic, userEvent.getUserId(), userEvent)
                .whenComplete((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed to send user interaction event to Kafka. userId={} itemId={} type={}",
                                userEvent.getUserId(), userEvent.getItemId(), userEvent.getEventType(), ex);
                    } else {
                        log.debug("Published user interaction event to Kafka. userId={} itemId={} type={}",
                                userEvent.getUserId(), userEvent.getItemId(), userEvent.getEventType());
                    }
                });
    }
}
