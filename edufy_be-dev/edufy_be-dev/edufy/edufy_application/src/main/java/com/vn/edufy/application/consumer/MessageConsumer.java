package com.vn.edufy.application.consumer;


import com.vn.edufy.business.dto.message.MessageDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.annotation.RetryableTopic;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.retry.annotation.Backoff;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class MessageConsumer {

    private final SimpMessagingTemplate messagingTemplate;

    @KafkaListener(topics = "messages-out", groupId = "ws-service-messages")
    @RetryableTopic(
            attempts = "5",
            backoff = @Backoff(delay = 10000, multiplier = 2)
    )
    public void receive(MessageDTO message) {
        messagingTemplate.convertAndSendToUser(message.getFrom(), "/queue/messages", message);
        messagingTemplate.convertAndSendToUser(message.getTo(), "/queue/messages", message);
    }
}
