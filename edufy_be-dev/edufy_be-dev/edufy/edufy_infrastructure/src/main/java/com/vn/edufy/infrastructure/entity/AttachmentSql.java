package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.enums.attachment.EntityTypeConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "attachments")
public class AttachmentSql extends BaseEntity {
    @Column(name = "url")
    private String url;
    @Column(name = "name")
    private String name;
    @Column(name = "entity_id")
    private String entityId;
    @Convert(converter = EntityTypeConverter.class)
    @Column(name = "entity_type", columnDefinition = "ENUM('Message','Tutor','TutorApplication','Contract','ContractSignature','Refund','Certificate','Session') DEFAULT 'Message'")
    private EntityType entityType = EntityType.MESSAGE;
    @Column(name="mime_type")
    private String mimeType;
}
