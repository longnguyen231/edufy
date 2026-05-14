package com.vn.edufy.business.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectCreateRequestDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectSearchRequestDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectUpdateRequestDTO;
import com.vn.edufy.business.dto.subject.AdminSubjectViewDTO;
import com.vn.edufy.business.dto.subject.SubjectAdminResponseDTO;
import com.vn.edufy.business.dto.subject.SubjectMetrics;
import com.vn.edufy.business.dto.subject.SubjectSearchCriteria;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.repository.GradeRepository;
import com.vn.edufy.business.repository.SubjectRepository;
import com.vn.edufy.business.service.SubjectService;
import com.vn.edufy.business.service.RecycleBinService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class SubjectServiceImpl implements SubjectService {
    private final SubjectRepository subjectRepository;
    private final GradeRepository gradeRepository;
    private final ExcelExportPort excelExportPort;
    private final RecycleBinService recycleBinService;
    private final ObjectMapper objectMapper;
    private static final int EXPORT_BATCH = 2000;
    private static final int MAX_NAME_LENGTH = 50;


    @Override
    public SubjectAdminResponseDTO createAdminSubject(AdminSubjectCreateRequestDTO request) {
        Subject subject = new Subject();
        subject.setName(request.getName());
        subject.setTitle(request.getTitle());
        subject.setGradeId(request.getGradeId());
        Subject saved = createSubject(subject);
        return toAdminResponse(saved);
    }

    @Override
    public SubjectAdminResponseDTO updateAdminSubject(String id, AdminSubjectUpdateRequestDTO request) {
        Subject subject = new Subject();
        subject.setName(request.getName());
        subject.setTitle(request.getTitle());
        subject.setGradeId(request.getGradeId());
        Subject updated = updateSubject(id, subject);
        return toAdminResponse(updated);
    }

    @Override
    public Subject createSubject(Subject subject) {
        String normalizedName = normalizeName(subject.getName());
        String gradeId = normalizeGradeId(subject.getGradeId());
        ensureGradeExists(gradeId);

        if (subjectRepository.existsByNameAndGrade(normalizedName, gradeId)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Môn học đã tồn tại trong khối lớp này",
                    HttpStatus.CONFLICT
            );
        }
        subject.setName(normalizedName);
        subject.setGradeId(gradeId);
        return subjectRepository.save(subject);
    }

    @Override
    public List<Subject> getAllSubjects() {
        return subjectRepository.findAll();
    }

    @Override
    public Subject updateSubject(String id, Subject subject) {
        Subject existing = subjectRepository.findById(id).orElseThrow(() -> new BusinessException(
                HttpStatus.NOT_FOUND.value(),
                "Không tìm thấy môn học",
                HttpStatus.NOT_FOUND
        ));
        String targetName = existing.getName();
        String targetGradeId = existing.getGradeId();
        if (subject.getName() != null) {
            targetName = normalizeName(subject.getName());
            existing.setName(targetName);
        }
        if (subject.getTitle() != null) {
            existing.setTitle(subject.getTitle());
        }
        if (subject.getGradeId() != null) {
            targetGradeId = normalizeGradeId(subject.getGradeId());
            ensureGradeExists(targetGradeId);
            existing.setGradeId(targetGradeId);
        }
        if (subject.getName() != null || subject.getGradeId() != null) {
            if (subjectRepository.existsByNameAndGradeExcludingId(targetName, targetGradeId, id)) {
                throw new BusinessException(
                        HttpStatus.CONFLICT.value(),
                        "Môn học đã tồn tại trong khối lớp này",
                        HttpStatus.CONFLICT
                );
            }
        }
        return subjectRepository.save(existing);
    }

    @Override
    public RecycleBinRecord deleteSubject(String id, DeletionMetadataDTO metadata) {
        Subject subject = subjectRepository.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Không tìm thấy môn học", HttpStatus.NOT_FOUND));
        SubjectMetrics metrics = subjectRepository.metrics(id);
        long tutorCount = metrics != null ? metrics.getTutorCount() : 0;
        long sessionCount = metrics != null ? metrics.getSessionCount() : 0;
        if (tutorCount > 0 || sessionCount > 0) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Không thể xóa môn học đang sử dụng",
                    HttpStatus.CONFLICT
            );
        }
        subjectRepository.softDelete(id);
        return recycleBinService.softDelete(metadata, new RecycleBinService.SnapshotData(
                toJson(subject),
                toJson(metrics)
        ));
    }

    @Override
    public Page<Subject> search(SubjectSearchCriteria criteria, Pageable pageable) {
        return subjectRepository.search(criteria, pageable);
    }

    @Override
    public Page<AdminSubjectViewDTO> searchWithMetrics(SubjectSearchCriteria criteria, Pageable pageable) {
        SubjectSearchCriteria working = criteria != null ? criteria : SubjectSearchCriteria.builder().build();
        return subjectRepository.search(working, pageable)
                .map(this::toAdminView);
    }

    @Override
    public Page<SubjectAdminResponseDTO> searchAdminSubjects(AdminSubjectSearchRequestDTO request) {
        AdminSubjectSearchRequestDTO working = normalizeSearchRequest(request);
        Pageable pageable = buildPageable(working);
        SubjectSearchCriteria criteria = SubjectSearchCriteria.builder()
                .keyword(working.getKeyword())
                .gradeId(working.getGradeId())
                .build();
        return subjectRepository.search(criteria, pageable)
                .map(this::toAdminResponse);
    }

    @Override
    public AdminSubjectViewDTO toAdminView(Subject subject) {
        SubjectMetrics metrics = subjectRepository.metrics(subject.getId());
        return AdminSubjectViewDTO.builder()
                .subject(subject)
                .tutorCount(metrics.getTutorCount())
                .sessionCount(metrics.getSessionCount())
                .build();
    }

    @Override
    public Subject getById(String id) {
        return subjectRepository.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Subject not found", HttpStatus.NOT_FOUND));
    }

    @Override
    public SubjectMetrics getMetrics(String subjectId) {
        return subjectRepository.metrics(subjectId);
    }

    @Override
    public byte[] exportSubjects(SubjectSearchCriteria criteria) {
        SubjectSearchCriteria working = criteria != null ? criteria : SubjectSearchCriteria.builder().build();
        int page = 0;
        java.util.List<java.util.List<Object>> rows = new java.util.ArrayList<>();
        Page<Subject> result;
        do {
            result = subjectRepository.search(working, PageRequest.of(page, EXPORT_BATCH));
            result.getContent().forEach(sub -> {
                SubjectMetrics metrics = subjectRepository.metrics(sub.getId());
                rows.add(java.util.List.of(
                        sub.getId(),
                        sub.getName(),
                        sub.getTitle(),
                        sub.getGradeId(),
                        metrics.getTutorCount(),
                        metrics.getSessionCount(),
                        sub.getCreatedDate(),
                        sub.getLastModifiedDate()
                ));
            });
            page++;
        } while (result.hasNext());

        var columns = java.util.List.of(
                ExcelExportPort.Column.builder().header("Subject ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Title").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Grade ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Tutors").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Sessions").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Created Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Last Modified Date").type(ExcelExportPort.ColumnType.DATE_TIME).build()
        );

        return excelExportPort.exportRevenueReport(ExcelExportPort.ExcelExportRequest.builder()
                .fileName("subjects.xlsx")
                .sheetName("Subjects")
                .title("Báo cáo môn học")
                .companyName("Edufy")
                .reportPeriod("Tất cả thời gian")
                .columns(columns)
                .rows(new java.util.ArrayList<>(rows))
                .build());
    }

    @Override
    public byte[] exportSubjects(AdminSubjectSearchRequestDTO request) {
        AdminSubjectSearchRequestDTO working = normalizeSearchRequest(request);
        SubjectSearchCriteria criteria = SubjectSearchCriteria.builder()
                .keyword(working.getKeyword())
                .gradeId(working.getGradeId())
                .build();
        return exportSubjects(criteria);
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private String normalizeName(String name) {
        String normalized = name == null ? null : name.trim();
        if (!StringUtils.hasText(normalized)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Subject name is required",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (normalized.length() > MAX_NAME_LENGTH) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Tên môn học không được vượt quá 50 ký tự",
                    HttpStatus.BAD_REQUEST
            );
        }
        return normalized;
    }

    private String normalizeGradeId(String gradeId) {
        return StringUtils.hasText(gradeId) ? gradeId.trim() : null;
    }

    private void ensureGradeExists(String gradeId) {
        if (!StringUtils.hasText(gradeId)) {
            return;
        }
        gradeRepository.getGradeById(gradeId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Không tìm thấy khối lớp với ID " + gradeId, HttpStatus.NOT_FOUND));
    }

    private AdminSubjectSearchRequestDTO normalizeSearchRequest(AdminSubjectSearchRequestDTO request) {
        AdminSubjectSearchRequestDTO working = Objects.requireNonNullElseGet(request, AdminSubjectSearchRequestDTO::new);
        if (working.getPage() == null || working.getPage() < 0) {
            working.setPage(0);
        }
        if (working.getSize() == null || working.getSize() < 1) {
            working.setSize(20);
        } else if (working.getSize() > 200) {
            working.setSize(200);
        }
        if (!StringUtils.hasText(working.getSort())) {
            working.setSort("createdDate,desc");
        }
        return working;
    }

    private Pageable buildPageable(AdminSubjectSearchRequestDTO request) {
        return PageRequest.of(request.getPage(), request.getSize(), parseSort(request.getSort()));
    }

    private Sort parseSort(String sortParam) {
        if (!StringUtils.hasText(sortParam)) {
            return Sort.by(Sort.Order.desc("createdDate"));
        }
        String[] parts = sortParam.split(",");
        String property = parts[0].trim();
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, property));
    }

    private SubjectAdminResponseDTO toAdminResponse(Subject subject) {
        SubjectMetrics metrics = subjectRepository.metrics(subject.getId());
        return new SubjectAdminResponseDTO(
                subject.getId(),
                subject.getName(),
                subject.getTitle(),
                subject.getGradeId(),
                metrics != null ? metrics.getTutorCount() : 0L,
                metrics != null ? metrics.getSessionCount() : 0L
        );
    }
}
