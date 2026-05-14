package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.infrastructure.entity.AttachmentSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Set;

public interface AttachmentRepositorySql extends JpaRepository<AttachmentSql, String> {
    List<AttachmentSql> findByEntityIdAndEntityTypeAndIsDeletedFalse(String entityId, EntityType entityType);

    @Query("""
    SELECT a FROM AttachmentSql a\s
    WHERE a.entityId IN :entityIds\s
      AND a.isDeleted = false
""")
    List<AttachmentSql> findByEntityIds(Set<String> entityIds);

    @Modifying
    @Query("UPDATE AttachmentSql a SET a.isDeleted = true WHERE a.id IN :ids")
    void deleteAllById(@Param("ids") Set<String> ids);


}
