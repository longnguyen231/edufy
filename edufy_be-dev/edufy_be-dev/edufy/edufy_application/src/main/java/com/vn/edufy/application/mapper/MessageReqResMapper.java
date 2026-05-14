package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.chat.MessageRequestDTO;
import com.vn.edufy.application.dto.request.message.EditMessageRequestDTO;
import com.vn.edufy.business.dto.message.EditMessageDTO;
import com.vn.edufy.business.dto.message.MessageDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface MessageReqResMapper {
    MessageDTO to(MessageRequestDTO messageRequestDTO);
    EditMessageDTO toEdit(EditMessageRequestDTO editMessageRequestDTO);
}
