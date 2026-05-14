package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.dto.notification.NotificationDTO;
import com.vn.edufy.business.repository.NotificationKafkaProducerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
@RequiredArgsConstructor
public class NotificationKafkaProducerRepositoryImpl implements NotificationKafkaProducerRepository {
    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Override
    public void sendNotification(NotificationDTO notificationDTO) {
        kafkaTemplate.send("notification", notificationDTO);
    }
}
