package com.vn.edufy.business.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.dto.recyclebin.RecycleBinFilterDTO;
import com.vn.edufy.business.dto.recyclebin.RecycleBinRecordViewDTO;
import com.vn.edufy.business.dto.recyclebin.RecycleBinSearchRequestDTO;
import com.vn.edufy.business.repository.GradeRepository;
import com.vn.edufy.business.repository.NewsRepository;
import com.vn.edufy.business.repository.RecycleBinRepository;
import com.vn.edufy.business.repository.SubjectRepository;
import com.vn.edufy.business.repository.SubscriptionRepository;
import com.vn.edufy.business.service.RecycleBinService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class RecycleBinServiceImpl implements RecycleBinService {

    private final RecycleBinRepository recycleBinRepository;
    private final SubjectRepository subjectRepository;
    private final NewsRepository newsRepository;
    private final GradeRepository gradeRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    @Transactional
    public RecycleBinRecord softDelete(DeletionMetadataDTO metadata, SnapshotData snapshot) {
        // idempotent: if record already exists for this entity, reuse it
        var existing = recycleBinRepository.findByEntity(metadata.getEntityType(), metadata.getEntityId());
        if (existing.isPresent()) {
            RecycleBinRecord record = existing.get();
            record.setDeletedAt(Instant.now());
            record.setReason(metadata.getReason());
            record.setModule(metadata.getModule());
            record.setSnapshot(snapshot != null ? snapshot.snapshotJson() : record.getSnapshot());
            record.setDependencies(snapshot != null ? snapshot.dependenciesJson() : record.getDependencies());
            record.setRestoreState(RecycleBinRecord.RestoreState.PENDING);
            record.setRestoreError(null);
            record.setPurgedAt(null);
            record.setLastModifiedDate(Instant.now());
            return recycleBinRepository.save(record);
        }

        RecycleBinRecord record = RecycleBinRecord.builder()
                // do NOT pre-set id so Hibernate treats it as new (avoids stale state)
                .entityId(metadata.getEntityId())
                .entityType(metadata.getEntityType())
                .tenantId(metadata.getTenantId())
                .deletedBy(metadata.getDeletedBy())
                .deletedAt(Instant.now())
                .module(metadata.getModule())
                .reason(metadata.getReason())
                .snapshot(snapshot != null ? snapshot.snapshotJson() : null)
                .dependencies(snapshot != null ? snapshot.dependenciesJson() : null)
                .restoreState(RecycleBinRecord.RestoreState.PENDING)
                .createdDate(Instant.now())
                .lastModifiedDate(Instant.now())
                .build();
        return recycleBinRepository.save(record);
    }

    @Override
    @Transactional
    public RecycleBinRecord restore(String entityType, String entityId) {
        RecycleBinRecord record = recycleBinRepository.findByEntity(entityType, entityId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Không tìm thấy bản ghi thùng rác", HttpStatus.NOT_FOUND));
        try {
            restoreOriginal(entityType, entityId);
            record.setRestoreState(RecycleBinRecord.RestoreState.SUCCESS);
            record.setRestoreError(null);
        } catch (Exception ex) {
            record.setRestoreState(RecycleBinRecord.RestoreState.FAILED);
            record.setRestoreError(ex.getMessage());
        }
        record.setLastModifiedDate(Instant.now());
        return recycleBinRepository.save(record);
    }

    @Override
    public RecycleBinRecordViewDTO restoreView(String entityType, String entityId) {
        return toView(restore(entityType, entityId));
    }

    @Override
    @Transactional
    public void purge(String entityType, String entityId) {
        RecycleBinRecord record = recycleBinRepository.findByEntity(entityType, entityId)
            .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Recycle record not found", HttpStatus.NOT_FOUND));
        try {
            hardDeleteOriginal(entityType, entityId);
        } catch (Exception ex) {
            log.warn("Không thể xóa bản gốc trong purge recycle bin {}:{} - tiếp tục xóa bản ghi thùng rác", entityType, entityId, ex);
        }
        try {
            recycleBinRepository.deleteById(record.getId());
        } catch (Exception ex) {
            log.warn("Không thể xóa bản ghi thùng rác {}:{} - có thể đã bị xóa trước đó", entityType, entityId, ex);
        }
    }

    @Override
    public Page<RecycleBinRecord> listDeleted(RecycleBinFilterDTO filter, Pageable pageable) {
        return recycleBinRepository.search(filter, pageable);
    }

    @Override
    public Page<RecycleBinRecordViewDTO> listDeleted(RecycleBinSearchRequestDTO request) {
        RecycleBinSearchRequestDTO working = normalizeRequest(request);
        Pageable pageable = buildPageable(working);
        RecycleBinFilterDTO filter = toFilter(working);
        return recycleBinRepository.search(filter, pageable)
                .map(this::toView);
    }

    @Override
    public List<RecycleBinRecord> findOldUnpurged(Instant deletedBefore) {
        return recycleBinRepository.findOldUnpurged(deletedBefore);
    }

    private void restoreOriginal(String entityType, String entityId) {
        String normalized = entityType == null ? "" : entityType.trim().toUpperCase();
        switch (normalized) {
            case "GRADE" -> {
                gradeRepository.getGradeByIdIncludingDeleted(entityId)
                        .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Không tìm thấy khối lớp để khôi phục", HttpStatus.NOT_FOUND));
                gradeRepository.restore(entityId);
            }
            case "SUBJECT", "SUBJECTS" -> {
                subjectRepository.findByIdIncludingDeleted(entityId)
                        .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Không tìm thấy môn học để khôi phục", HttpStatus.NOT_FOUND));
                subjectRepository.restore(entityId);
            }
            case "NEWS" -> {
                newsRepository.findByIdIncludingDeleted(entityId)
                        .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Không tìm thấy bản tin để khôi phục", HttpStatus.NOT_FOUND));
                newsRepository.restore(entityId);
            }
            case "SUBSCRIPTION_PLAN" -> {
                subscriptionRepository.getSubscriptionPlanByIdIncludingDeleted(entityId)
                        .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Không tìm thấy gói đăng ký để khôi phục", HttpStatus.NOT_FOUND));
                subscriptionRepository.restore(entityId);
            }
            default -> throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Loại thực thể không hỗ trợ: " + entityType, HttpStatus.BAD_REQUEST);
        }
    }

    private void hardDeleteOriginal(String entityType, String entityId) {
        String normalized = entityType == null ? "" : entityType.trim().toUpperCase();
        switch (normalized) {
            case "GRADE" -> {
                try {
                    subjectRepository.detachGrade(entityId);
                } catch (Exception ex) {
                    log.warn("Không thể detach subject khỏi grade {}. Tiếp tục xóa grade.", entityId, ex);
                }
                gradeRepository.hardDelete(entityId);
            }
            case "SUBJECT", "SUBJECTS" -> subjectRepository.hardDelete(entityId);
            case "NEWS" -> newsRepository.hardDelete(entityId);
            case "SUBSCRIPTION_PLAN" -> subscriptionRepository.hardDelete(entityId);
            default -> throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Loại thực thể không hỗ trợ: " + entityType, HttpStatus.BAD_REQUEST);
        }
    }

    private RecycleBinRecordViewDTO toView(RecycleBinRecord record) {
        if (record == null) {
            return null;
        }
        return RecycleBinRecordViewDTO.builder()
                .id(record.getId())
                .entityId(record.getEntityId())
                .entityType(record.getEntityType())
                .displayName(resolveDisplayName(record))
                .tenantId(record.getTenantId())
                .deletedBy(record.getDeletedBy())
                .deletedAt(record.getDeletedAt())
                .module(record.getModule())
                .reason(record.getReason())
                .snapshot(record.getSnapshot())
                .dependencies(record.getDependencies())
                .purgedAt(record.getPurgedAt())
                .restoreState(record.getRestoreState() != null ? record.getRestoreState().name() : null)
                .restoreError(record.getRestoreError())
                .build();
    }

    private String resolveDisplayName(RecycleBinRecord record) {
        JsonNode snapshot = null;
        try {
            snapshot = record.getSnapshot() != null ? objectMapper.readTree(record.getSnapshot()) : null;
        } catch (Exception ignored) {
            // snapshot is optional; fall back to defaults
        }
        String entityType = record.getEntityType() != null ? record.getEntityType().toUpperCase() : "";
        String resolved = switch (entityType) {
            case "GRADE" -> firstNonEmpty(snapshot, "name");
            case "SUBJECT", "SUBJECTS" -> firstNonEmpty(snapshot, "name", "title");
            case "SUBSCRIPTION_PLAN" -> firstNonEmpty(snapshot, "name");
            case "NEWS" -> firstNonEmpty(snapshot, "title", "name");
            default -> firstNonEmpty(snapshot, "name", "title", "fullName", "username", "email");
        };
        if (resolved == null || resolved.isBlank() || "UNKNOWN".equals(resolved)) {
            return record.getEntityId() != null ? record.getEntityId() : "UNKNOWN";
        }
        return resolved;
    }

    private String firstNonEmpty(JsonNode snapshot, String... fields) {
        if (snapshot != null) {
            for (String field : fields) {
                JsonNode node = snapshot.get(field);
                if (node != null && !node.asText("").isBlank()) {
                    return node.asText();
                }
            }
        }
        return "UNKNOWN";
    }

    private RecycleBinSearchRequestDTO normalizeRequest(RecycleBinSearchRequestDTO request) {
        RecycleBinSearchRequestDTO working = request != null ? request : new RecycleBinSearchRequestDTO();
        if (working.getPage() == null || working.getPage() < 0) {
            working.setPage(0);
        }
        if (working.getSize() == null || working.getSize() < 1) {
            working.setSize(20);
        } else if (working.getSize() > 200) {
            working.setSize(200);
        }
        if (working.getSort() == null || working.getSort().isBlank()) {
            working.setSort("deletedAt,desc");
        }
        return working;
    }

    private Pageable buildPageable(RecycleBinSearchRequestDTO request) {
        return PageRequest.of(request.getPage(), request.getSize(), parseSort(request.getSort()));
    }

    private Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Order.desc("deletedAt"));
        }
        String[] parts = sort.split(",");
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, parts[0]));
    }

    private RecycleBinFilterDTO toFilter(RecycleBinSearchRequestDTO request) {
        return RecycleBinFilterDTO.builder()
                .entityType(request.getEntityType())
                .deletedBy(request.getDeletedBy())
                .module(request.getModule())
                .keyword(request.getKeyword())
                .deletedFrom(parseInstant(request.getDeletedFrom()))
                .deletedTo(parseInstant(request.getDeletedTo()))
                .build();
    }

    private Instant parseInstant(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return OffsetDateTime.parse(value).toInstant();
        } catch (DateTimeParseException ignored) {
            return null;
        }
    }
}
