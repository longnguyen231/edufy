package com.vn.edufy.worker.config;

import com.vn.edufy.common.dto.AdminNotificationMailDTO;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.springframework.boot.autoconfigure.kafka.KafkaProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.ConcurrentKafkaListenerContainerFactory;
import org.springframework.kafka.core.ConsumerFactory;
import org.springframework.kafka.core.DefaultKafkaConsumerFactory;
import org.springframework.kafka.listener.CommonErrorHandler;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.support.serializer.ErrorHandlingDeserializer;
import org.springframework.kafka.support.serializer.JsonDeserializer;

import java.util.HashMap;
import java.util.Map;

@Configuration
public class AdminNotificationKafkaConfig {

    private final KafkaProperties kafkaProperties;

    public AdminNotificationKafkaConfig(KafkaProperties kafkaProperties) {
        this.kafkaProperties = kafkaProperties;
    }

    @Bean
    public ConsumerFactory<String, AdminNotificationMailDTO> adminNotificationConsumerFactory() {
        Map<String, Object> props = new HashMap<>(kafkaProperties.buildConsumerProperties());
        props.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, ErrorHandlingDeserializer.class);
        props.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, ErrorHandlingDeserializer.class);
        props.put(ErrorHandlingDeserializer.KEY_DESERIALIZER_CLASS, StringDeserializer.class);
        props.put(ErrorHandlingDeserializer.VALUE_DESERIALIZER_CLASS, JsonDeserializer.class);
        props.put(JsonDeserializer.VALUE_DEFAULT_TYPE, AdminNotificationMailDTO.class.getName());
        props.put(JsonDeserializer.TRUSTED_PACKAGES, "com.vn.edufy.common.dto,com.vn.edufy.*");
        props.put(JsonDeserializer.USE_TYPE_INFO_HEADERS, false);
        return new DefaultKafkaConsumerFactory<>(props);
    }

    @Bean
    public ConcurrentKafkaListenerContainerFactory<String, AdminNotificationMailDTO> adminNotificationKafkaListenerFactory(
            ConsumerFactory<String, AdminNotificationMailDTO> adminNotificationConsumerFactory,
            CommonErrorHandler adminNotificationErrorHandler) {
        ConcurrentKafkaListenerContainerFactory<String, AdminNotificationMailDTO> factory =
                new ConcurrentKafkaListenerContainerFactory<>();
        factory.setConsumerFactory(adminNotificationConsumerFactory);
        factory.setCommonErrorHandler(adminNotificationErrorHandler);
        return factory;
    }

    @Bean
    public CommonErrorHandler adminNotificationErrorHandler() {
        // DefaultErrorHandler allows the listener to skip poison records after logging.
        // If legacy messages remain incompatible, operators can purge the topic or move offsets manually.
        return new DefaultErrorHandler();
    }
}
