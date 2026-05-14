package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.RecycleBinRecordSql;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;

public interface RecycleBinRecordRepositorySql extends JpaRepository<RecycleBinRecordSql, String> {
    Page<RecycleBinRecordSql> findAllByRestoreStateNotAndPurgedAtIsNullAndEntityTypeContainingIgnoreCaseAndDeletedByContainingIgnoreCase(
            String restoreState, String entityType, String deletedBy, Pageable pageable);

    Page<RecycleBinRecordSql> findAllByEntityTypeContainingIgnoreCaseAndDeletedByContainingIgnoreCase(
            String entityType, String deletedBy, Pageable pageable);

    Page<RecycleBinRecordSql> findAllByEntityTypeAndEntityId(String entityType, String entityId, Pageable pageable);

    List<RecycleBinRecordSql> findByPurgedAtIsNullAndDeletedAtBefore(Instant deletedAt);
}
