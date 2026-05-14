package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.attachment.AttachmentTutorRequestDTO;
import com.vn.edufy.business.dto.attachment.AttachmentTutorDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AttachmentReqResMapper {
    AttachmentTutorDTO from(AttachmentTutorRequestDTO attachmentTutorRequestDTO);
}
