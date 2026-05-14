package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.infrastructure.jpa.AttachmentRepositorySql;
import com.vn.edufy.infrastructure.mapper.AttachmentSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Repository
@RequiredArgsConstructor
public class AttachmentRepositoryImpl implements AttachmentRepository {


    private final AttachmentRepositorySql attachmentRepositorySql;
    private final AttachmentSqlMapper attachmentSqlMapper;

    @Override
    public Attachment save(Attachment attachment) {
        var saved = attachmentRepositorySql.save(attachmentSqlMapper.to(attachment));
        return attachmentSqlMapper.from(saved);
    }

    @Override
    public List<Attachment> findByEntityIdAndType(String entityId, EntityType entityType) {
        return attachmentRepositorySql.findByEntityIdAndEntityTypeAndIsDeletedFalse(entityId, entityType)
                .stream()
                .map(attachmentSqlMapper::from)
                .collect(Collectors.toList());
    }

    @Override
    public void saveAll(List<Attachment> attachments) {
        var entities = attachments.stream()
                .map(attachmentSqlMapper::to)
                .collect(Collectors.toList());
        attachmentRepositorySql.saveAll(entities);
    }

    @Override
    public List<Attachment> findByEntityIds(Set<String> entityIds) {
        return attachmentRepositorySql.findByEntityIds(entityIds)
                .stream()
                .map(attachmentSqlMapper::from)
                .toList();
    }

    @Override
    public void deleteByIds(Set<String> ids) {
        attachmentRepositorySql.deleteAllById(ids);
    }
}
