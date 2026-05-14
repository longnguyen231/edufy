package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.dto.message.MessageDTO;
import com.vn.edufy.business.repository.MessageKafkaProducerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class MessageKafkaProducerRepositoryImpl implements MessageKafkaProducerRepository {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Override
    public void sendMessage(MessageDTO message) {
        String key = message.getFrom().compareTo(message.getTo()) < 0
                ? message.getFrom() + "_" + message.getTo()
                : message.getTo() + "_" + message.getFrom();
        kafkaTemplate.send("messages-out", key, message);
    }
}
