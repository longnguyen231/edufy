package com.vn.edufy.worker.consumer;

import com.vn.edufy.business.dto.aws.UserEvent;
import com.vn.edufy.business.service.RecommendationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.annotation.RetryableTopic;
import org.springframework.retry.annotation.Backoff;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class PersonalizeEventConsumer {

    private final RecommendationService recommendationService;

    @RetryableTopic(
            attempts = "5",
            backoff = @Backoff(delay = 5000, multiplier = 2)
    )
    @KafkaListener(
            topics = "${app.kafka.personalize.topic:personalize-interactions}",
            groupId = "${app.kafka.personalize.group-id:personalize-interactions-consumer}"
    )
    public void consume(UserEvent event) {
        try {
            recommendationService.putEvents(event);
        } catch (Exception ex) {
            log.error("Failed to publish interaction event to Personalize. user={} item={} type={}",
                    event.getUserId(), event.getItemId(), event.getEventType(), ex);
        }
    }
}
