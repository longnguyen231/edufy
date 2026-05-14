package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.common.enums.attachment.EntityType;

import java.util.List;
import java.util.Set;

public interface AttachmentRepository {
    Attachment save(Attachment attachment);
    List<Attachment> findByEntityIdAndType(String entityId, EntityType entityType);
    void saveAll(List<Attachment> attachments);
    List<Attachment> findByEntityIds(Set<String> entityIds);
    void deleteByIds(Set<String> ids);
}
