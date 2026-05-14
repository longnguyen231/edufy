package com.vn.edufy.application.consumer;

import com.vn.edufy.business.dto.notification.NotificationDTO;
import com.vn.edufy.business.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.annotation.RetryableTopic;
import org.springframework.retry.annotation.Backoff;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class NotificationConsumer {

    private final NotificationService notificationService;

    @KafkaListener(topics = "notification", groupId = "ws-service-notification")
    @RetryableTopic(
            attempts = "3",
            backoff = @Backoff(delay = 5000, multiplier = 2)
    )
    public void receive(NotificationDTO notificationDTO) {
        notificationService.sendToUser(notificationDTO);
    }
}
