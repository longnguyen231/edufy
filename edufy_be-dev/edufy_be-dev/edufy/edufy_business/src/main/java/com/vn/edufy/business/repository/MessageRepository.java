package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

public interface MessageRepository {
    Message saveMessage(Message message);
    Page<Message> findMessageHistory(String senderId, String receiverId, Pageable pageable);
    Page<Message> findLatestConversations(String userId, Pageable pageable);
    Optional<Message> findMessageByIdAndSenderId(String id, String senderId);
    void restoreMessage(String id);
}
