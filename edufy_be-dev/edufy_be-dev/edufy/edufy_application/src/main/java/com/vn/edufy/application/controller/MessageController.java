package com.vn.edufy.application.controller;

import com.vn.edufy.application.dto.request.chat.MessageRequestDTO;
import com.vn.edufy.application.mapper.MessageReqResMapper;
import com.vn.edufy.business.service.MessageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.List;


@Controller
@Slf4j
@RequiredArgsConstructor
public class MessageController {

    private final MessageReqResMapper messageReqResMapper;
    private final MessageService messageService;


    @MessageMapping("/private-message")
    public void sendPrivateMessage(@Payload @Valid MessageRequestDTO message,
                                   Principal principal) {
        message.setFrom(principal.getName());
          if (message.getAttachments() == null) {
            message.setAttachments(List.of());
        }
        messageService.sendPrivateMessage(messageReqResMapper.to(message), principal);
    }
}
