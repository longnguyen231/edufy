package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Message;
import com.vn.edufy.business.dto.message.*;
import org.springframework.data.domain.Page;

import java.security.Principal;

public interface MessageService {
    void sendPrivateMessage(MessageDTO messageDTO, Principal principal);
    void saveMessage(Message message);
    Page<MessageHistoryDTO> findMessageHistory(MessageSearchDTO messageSearchDTO);
    Page<MessageConversationDTO> findConversations(MessageConversationSearchDTO messageConversationSearchDTO);
    void restoreMessage(String id);
    void editMessage(String id, EditMessageDTO editMessageDTO);
}
