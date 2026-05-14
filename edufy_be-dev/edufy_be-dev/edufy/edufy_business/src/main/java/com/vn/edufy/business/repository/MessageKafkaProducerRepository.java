package com.vn.edufy.business.repository;

import com.vn.edufy.business.dto.message.MessageDTO;

public interface MessageKafkaProducerRepository {
    void sendMessage(MessageDTO messageDTO);
}
