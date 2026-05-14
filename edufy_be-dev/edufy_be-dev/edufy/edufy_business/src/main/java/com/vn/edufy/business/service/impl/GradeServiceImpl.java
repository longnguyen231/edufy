package com.vn.edufy.business.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Grade;
import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.dto.grade.AdminGradeResponseDTO;
import com.vn.edufy.business.dto.grade.AdminGradeViewDTO;
import com.vn.edufy.business.dto.grade.GradeMetrics;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.repository.GradeRepository;
import com.vn.edufy.business.repository.SubjectRepository;
import com.vn.edufy.business.service.RecycleBinService;
import com.vn.edufy.business.service.GradeService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;


@Service
@RequiredArgsConstructor
public class GradeServiceImpl implements GradeService {
    private final GradeRepository gradeRepository;
    private final ExcelExportPort excelExportPort;
    private final RecycleBinService recycleBinService;
    private final ObjectMapper objectMapper;
    private final SubjectRepository subjectRepository;
    private static final int EXPORT_BATCH = 2000;

    @Override
    public Grade createGrade(Grade grade) {
        String name = grade.getName() == null ? null : grade.getName().trim();
        if (!StringUtils.hasText(name)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Tên khối lớp là bắt buộc",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (gradeRepository.existsByName(name)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Tên khối lớp đã tồn tại",
                    HttpStatus.CONFLICT
            );
        }
        grade.setName(name);
        return gradeRepository.save(grade);
    }

    @Override
    public Grade updateGrade(String id, Grade grade) {
        Grade existing = getById(id);
        if (grade.getName() != null) {
            String normalizedName = grade.getName().trim();
            if (!StringUtils.hasText(normalizedName)) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Tên khối lớp là bắt buộc",
                        HttpStatus.BAD_REQUEST
                );
            }
            if (!normalizedName.equalsIgnoreCase(existing.getName())
                    && gradeRepository.existsByNameExcludingId(normalizedName, id)) {
                throw new BusinessException(
                        HttpStatus.CONFLICT.value(),
                        "Tên khối lớp đã tồn tại",
                        HttpStatus.CONFLICT
                );
            }
            existing.setName(normalizedName);
        }
        return gradeRepository.save(existing);
    }

    @Override
    public RecycleBinRecord deleteGrade(String id, DeletionMetadataDTO metadata) {
        Grade existing = getById(id);
        gradeRepository.softDelete(id);
        GradeMetrics metrics = gradeRepository.metrics(id);
        return recycleBinService.softDelete(metadata, new RecycleBinService.SnapshotData(
                toJson(existing),
                toJson(metrics)
        ));
    }

    @Override
    public RecycleBinRecord deleteGrade(String id, String module, String reason, String deletedBy) {
        DeletionMetadataDTO metadata = DeletionMetadataDTO.builder()
                .entityType("GRADE")
                .entityId(id)
                .module(module)
                .reason(reason)
                .deletedBy(deletedBy)
                .build();
        return deleteGrade(id, metadata);
    }

    @Override
    public Grade getById(String id) {
        var grade = gradeRepository.getGradeById(id)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy khối lớp",
                        HttpStatus.NOT_FOUND
                ));
        List<Subject> subjects = subjectRepository.getSubjectsByGradeId(id);
        grade.setSubjects(subjects);
        return grade;
    }

    @Override
    public Page<Grade> search(String keyword, Pageable pageable) {
        return gradeRepository.search(keyword, pageable);
    }

    @Override
    public Page<AdminGradeViewDTO> searchWithMetrics(String keyword, Pageable pageable) {
        String workingKeyword = keyword;
        return gradeRepository.search(workingKeyword, pageable)
                .map(this::toAdminView);
    }

    @Override
    public Page<AdminGradeResponseDTO> searchAdmin(String keyword, int page, int size, String sort) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 200), buildSort(sort));
        return searchWithMetrics(keyword, pageable)
                .map(this::toAdminResponse);
    }

    @Override
    public AdminGradeResponseDTO toAdminResponse(Grade grade) {
        return toAdminResponse(toAdminView(grade));
    }

    @Override
    public AdminGradeResponseDTO toAdminResponse(AdminGradeViewDTO view) {
        return AdminGradeResponseDTO.builder()
                .id(view.getGrade().getId())
                .name(view.getGrade().getName())
                .subjectCount(view.getSubjectCount())
                .tutorCount(view.getTutorCount())
                .sessionCount(view.getSessionCount())
                .build();
    }

    @Override
    public AdminGradeViewDTO toAdminView(Grade grade) {
        GradeMetrics metrics = gradeRepository.metrics(grade.getId());
        return AdminGradeViewDTO.builder()
                .grade(grade)
                .subjectCount(metrics.getSubjectCount())
                .tutorCount(metrics.getTutorCount())
                .sessionCount(metrics.getSessionCount())
                .build();
    }

    @Override
    public GradeMetrics getMetrics(String gradeId) {
        return gradeRepository.metrics(gradeId);
    }

    @Override
    public byte[] exportGrades(String keyword) {
        int page = 0;
        java.util.List<java.util.List<Object>> rows = new java.util.ArrayList<>();
        Page<Grade> result;
        do {
            result = gradeRepository.search(keyword, PageRequest.of(page, EXPORT_BATCH));
            result.getContent().forEach(g -> {
                GradeMetrics metrics = gradeRepository.metrics(g.getId());
                rows.add(java.util.List.of(
                        g.getId(),
                        g.getName(),
                        metrics.getSubjectCount(),
                        metrics.getTutorCount(),
                        metrics.getSessionCount(),
                        g.getCreatedDate(),
                        g.getLastModifiedDate()
                ));
            });
            page++;
        } while (result.hasNext());

        var columns = java.util.List.of(
                ExcelExportPort.Column.builder().header("Grade ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Subjects").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Tutors").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Sessions").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Created Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Last Modified Date").type(ExcelExportPort.ColumnType.DATE_TIME).build()
        );
        return excelExportPort.exportRevenueReport(ExcelExportPort.ExcelExportRequest.builder()
                .fileName("grades.xlsx")
                .sheetName("Grades")
                .title("Báo cáo khối lớp")
                .companyName("Edufy")
                .reportPeriod("Tất cả thời gian")
                .columns(columns)
                .rows(new java.util.ArrayList<>(rows))
                .build());
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private Sort buildSort(String sortParam) {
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
}
