package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.infrastructure.entity.AttachmentSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AttachmentSqlMapper {
    AttachmentSql to(Attachment attachment);

    Attachment from(AttachmentSql attachmentSql);
}
