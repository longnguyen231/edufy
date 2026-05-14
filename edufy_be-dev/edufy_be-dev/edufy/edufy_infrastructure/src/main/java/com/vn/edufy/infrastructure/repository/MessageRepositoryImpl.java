package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Message;
import com.vn.edufy.business.repository.MessageRepository;
import com.vn.edufy.infrastructure.jpa.MessageRepositorySql;
import com.vn.edufy.infrastructure.mapper.MessageSqlMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
@Slf4j
@RequiredArgsConstructor
public class MessageRepositoryImpl implements MessageRepository {

    private final MessageRepositorySql messageRepositorySql;
    private final MessageSqlMapper messageSqlMapper;

    @Override
    public Message saveMessage(Message message) {
        var savedEntity = messageRepositorySql.save(messageSqlMapper.to(message));
        Message savedMessage = messageSqlMapper.from(savedEntity);
        savedMessage.setAttachments(message.getAttachments());
        return savedMessage;
    }

    @Override
    public Optional<Message> findMessageByIdAndSenderId(String id, String senderId) {
        return messageRepositorySql.findMessageByIdAndSenderId(id, senderId)
                .map(messageSqlMapper::from);
    }

    @Override
    public void restoreMessage(String id) {
        messageRepositorySql.restoreMessage(id);
    }

    @Override
    public Page<Message> findMessageHistory(String senderId, String receiverId, Pageable pageable) {
        Pageable pageableOverrideSort = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "createdDate")
        );
        return messageRepositorySql.findChatHistory(senderId, receiverId, pageableOverrideSort)
                .map(messageSqlMapper::from);
    }

    @Override
    public Page<Message> findLatestConversations(String userId, Pageable pageable) {
        Pageable pageableOverrideSort = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                Sort.unsorted()
        );
        return messageRepositorySql.findLatestConversations(userId, pageableOverrideSort)
                .map(messageSqlMapper::from);
    }

}
