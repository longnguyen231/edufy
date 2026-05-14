package com.vn.edufy.business.dto.attachment;

import com.vn.edufy.common.enums.attachment.EntityType;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AttachmentMessageDTO {
    private String url;
    private EntityType entityType;
}
