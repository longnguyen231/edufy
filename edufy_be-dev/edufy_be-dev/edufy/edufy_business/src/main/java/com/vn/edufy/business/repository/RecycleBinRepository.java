package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.dto.recyclebin.RecycleBinFilterDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.Optional;
import java.util.List;

public interface RecycleBinRepository {
    RecycleBinRecord save(RecycleBinRecord record);

    void deleteById(String id);

    Optional<RecycleBinRecord> findById(String id);

    Optional<RecycleBinRecord> findByEntity(String entityType, String entityId);

    Page<RecycleBinRecord> search(RecycleBinFilterDTO filter, Pageable pageable);

    List<RecycleBinRecord> findOldUnpurged(Instant deletedBefore);
}
