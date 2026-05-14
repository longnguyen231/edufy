package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.message.EditMessageRequestDTO;
import com.vn.edufy.application.mapper.MessageReqResMapper;
import com.vn.edufy.business.dto.message.MessageConversationDTO;
import com.vn.edufy.business.dto.message.MessageConversationSearchDTO;
import com.vn.edufy.business.dto.message.MessageHistoryDTO;
import com.vn.edufy.business.dto.message.MessageSearchDTO;
import com.vn.edufy.business.service.MessageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/messages")
public class MessageRestController {
    private final MessageService messageService;
    private final MessageReqResMapper messageReqResMapper;

    @GetMapping
    public BaseResponse<List<MessageHistoryDTO>> findMessageHistory(@ModelAttribute @Valid MessageSearchDTO messageSearchDTO) {
        var messageHistoryPage = messageService.findMessageHistory(messageSearchDTO);
        return BaseResponse.success(messageHistoryPage, "Lấy lịch sử thành công");
    }

    @GetMapping("/conversations")
    public BaseResponse<List<MessageConversationDTO>> findConversations(@ModelAttribute @Valid MessageConversationSearchDTO messageConversationSearchDTO) {
        var conversations = messageService.findConversations(messageConversationSearchDTO);
        return BaseResponse.success(conversations, "Lấy danh sách thành công");
    }

    @DeleteMapping("{id}")
    public BaseResponse<String> deleteMessage(@PathVariable String id) {
        messageService.restoreMessage(id);
        return BaseResponse.success();
    }

    @PatchMapping("{id}")
    public BaseResponse<Void> editMessage(@PathVariable String id, @RequestBody EditMessageRequestDTO editMessageRequestDTO) {
        messageService.editMessage(id, messageReqResMapper.toEdit(editMessageRequestDTO));
        return BaseResponse.success();
    }
}
