package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.dto.recyclebin.RecycleBinFilterDTO;
import com.vn.edufy.business.dto.recyclebin.RecycleBinRecordViewDTO;
import com.vn.edufy.business.dto.recyclebin.RecycleBinSearchRequestDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface RecycleBinService {

    RecycleBinRecord softDelete(DeletionMetadataDTO metadata, SnapshotData snapshot);

    RecycleBinRecord restore(String entityType, String entityId);
    RecycleBinRecordViewDTO restoreView(String entityType, String entityId);

    void purge(String entityType, String entityId);

    Page<RecycleBinRecord> listDeleted(RecycleBinFilterDTO filter, Pageable pageable);
    Page<RecycleBinRecordViewDTO> listDeleted(RecycleBinSearchRequestDTO request);

    java.util.List<RecycleBinRecord> findOldUnpurged(java.time.Instant deletedBefore);

    record SnapshotData(String snapshotJson, String dependenciesJson) { }
}
