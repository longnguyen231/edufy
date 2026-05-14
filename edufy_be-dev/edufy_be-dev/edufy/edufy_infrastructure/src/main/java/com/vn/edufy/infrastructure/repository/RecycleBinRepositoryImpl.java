package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.dto.recyclebin.RecycleBinFilterDTO;
import com.vn.edufy.business.repository.RecycleBinRepository;
import com.vn.edufy.infrastructure.jpa.RecycleBinRecordRepositorySql;
import com.vn.edufy.infrastructure.mapper.RecycleBinRecordSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class RecycleBinRepositoryImpl implements RecycleBinRepository {

    private final RecycleBinRecordRepositorySql jpaRepository;
    private final RecycleBinRecordSqlMapper mapper;

    @Override
    public RecycleBinRecord save(RecycleBinRecord record) {
        var saved = jpaRepository.save(mapper.toSql(record));
        return mapper.fromSql(saved);
    }

    @Override
    public void deleteById(String id) {
        jpaRepository.deleteById(id);
    }

    @Override
    public Optional<RecycleBinRecord> findById(String id) {
        return jpaRepository.findById(id).map(mapper::fromSql);
    }

    @Override
    public Optional<RecycleBinRecord> findByEntity(String entityType, String entityId) {
        return jpaRepository.findAllByEntityTypeAndEntityId(entityType, entityId, org.springframework.data.domain.PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .map(mapper::fromSql);
    }

    @Override
    public Page<RecycleBinRecord> search(RecycleBinFilterDTO filter, Pageable pageable) {
        String entityType = filter.getEntityType() == null ? "" : filter.getEntityType();
        String deletedBy = filter.getDeletedBy() == null ? "" : filter.getDeletedBy();
        return jpaRepository
                .findAllByRestoreStateNotAndPurgedAtIsNullAndEntityTypeContainingIgnoreCaseAndDeletedByContainingIgnoreCase(
                        RecycleBinRecord.RestoreState.SUCCESS.name(),
                        entityType,
                        deletedBy,
                        pageable
                )
                .map(mapper::fromSql);
    }

    @Override
    public List<RecycleBinRecord> findOldUnpurged(Instant deletedBefore) {
        return jpaRepository.findByPurgedAtIsNullAndDeletedAtBefore(deletedBefore)
                .stream()
                .map(mapper::fromSql)
                .toList();
    }
}
