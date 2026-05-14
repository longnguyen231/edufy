package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.admin.AdminProfileUpdate;
import com.vn.edufy.business.domain.admin.AdminStatusChange;
import com.vn.edufy.business.dto.admin.AdminSearchDTO;
import com.vn.edufy.business.dto.student.admin.*;
import com.vn.edufy.business.dto.student.admin.AdminStudentSearchCriteriaDTO;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.port.NotificationEmailPort;
import com.vn.edufy.business.repository.StudentManagementRepository;
import com.vn.edufy.business.repository.StudentMetricsRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.StudentManagementService;
import com.vn.edufy.business.service.handler.StudentDomainEventHandler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class StudentManagementServiceImpl implements StudentManagementService {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "createddate", "createdDate",
            "lastmodifieddate", "lastModifiedDate",
            "firstname", "firstName",
            "lastname", "lastName"
    );

    private final StudentManagementRepository studentManagementRepository;
    private final StudentMetricsRepository studentMetricsRepository;
    private final UserRepository<Student> studentUserRepository;
    private final ExcelExportPort excelExportPort;
    private final Optional<NotificationEmailPort> notificationEmailPort;

    @Override
    public Page<AdminStudentSummaryView> search(AdminStudentSearchRequestDTO request) {
        AdminStudentSearchRequestDTO working = normalizeSearchRequest(request);
        Pageable pageable = buildPageable(working);
        AdminStudentSearchCriteriaDTO criteria = toCriteria(working);
        Page<Student> students = studentManagementRepository.search(criteria, pageable);
        List<AdminStudentSummaryView> summaries = students.stream()
                .map(this::toSummaryView)
                .toList();
        return new PageImpl<>(summaries, pageable, students.getTotalElements());
    }

    @Override
    public AdminStudentDetailViewDTO getDetail(String studentId) {
        Student student = getStudentOrThrow(studentId);
        return toDetailView(student, fetchStudentMetrics(studentId));
    }

    @Override
    public AdminStudentDetailViewDTO updateStatus(String studentId, StudentStatusUpdateRequestDTO request) {
        StudentStatusUpdateCommandDTO command = StudentStatusUpdateCommandDTO.builder()
                .studentId(studentId)
                .status(request != null ? request.getStatus() : null)
                .build();
        Student updated = applyStatusUpdate(command);
        return toDetailView(updated, fetchStudentMetrics(updated.getId()));
    }

    @Override
    public AdminStudentDetailViewDTO updateProfile(String studentId, StudentProfileUpdateRequestDTO request) {
        StudentProfileUpdateCommandDTO command = StudentProfileUpdateCommandDTO.builder()
                .studentId(studentId)
                .firstName(request != null ? request.getFirstName() : null)
                .lastName(request != null ? request.getLastName() : null)
                .phone(request != null ? request.getPhone() : null)
                .avatar(request != null ? request.getAvatar() : null)
                .dateOfBirth(request != null ? request.getDateOfBirth() : null)
                .verified(request != null ? request.getVerified() : null)
                .build();
        Student updated = applyProfileUpdate(command);
        return toDetailView(updated, fetchStudentMetrics(updated.getId()));
    }

    @Override
    public AdminStudentDetailViewDTO updateVipFlag(String studentId, StudentFlagUpdateRequestDTO request) {
        StudentAdminActionCommandDTO command = buildFlagCommand(studentId, request, true, "VIP");
        Student updated = applyFlagUpdate(command, "vip");
        return toDetailView(updated, fetchStudentMetrics(updated.getId()));
    }

    @Override
    public AdminStudentDetailViewDTO updateHighRiskFlag(String studentId, StudentFlagUpdateRequestDTO request) {
        StudentAdminActionCommandDTO command = buildFlagCommand(studentId, request, true, "HIGH_RISK");
        Student updated = applyFlagUpdate(command, "highRisk");
        return toDetailView(updated, fetchStudentMetrics(updated.getId()));
    }

    @Override
    public AdminStudentDetailViewDTO lockAccount(String studentId, StudentFlagUpdateRequestDTO request) {
        StudentAdminActionCommandDTO command = buildFlagCommand(studentId, request, true, "LOCK");
        Student updated = applyLockChange(command, "UNLOCKED", "LOCKED");
        return toDetailView(updated, fetchStudentMetrics(updated.getId()));
    }

    @Override
    public AdminStudentDetailViewDTO unlockAccount(String studentId, StudentFlagUpdateRequestDTO request) {
        StudentAdminActionCommandDTO command = buildFlagCommand(studentId, request, false, "UNLOCK");
        Student updated = applyLockChange(command, "LOCKED", "UNLOCKED");
        return toDetailView(updated, fetchStudentMetrics(updated.getId()));
    }

    @Override
    public AdminStudentDetailViewDTO resendVerification(String studentId, StudentResendVerificationRequestDTO request) {
        StudentAdminActionCommandDTO command = StudentAdminActionCommandDTO.builder()
                .studentId(studentId)
                .action("RESEND_VERIFICATION")
                .performedBy(request != null ? request.getPerformedBy() : null)
                .note(request != null ? request.getNote() : null)
                .build();
        Student student = getStudentOrThrow(studentId);
        student.recordProfileUpdate(buildActionProfileUpdate(command, "resendVerification"));
        studentUserRepository.save(student);
        publishStudentEvents(student);
        return toDetailView(student, fetchStudentMetrics(studentId));
    }

    @Override
    public byte[] exportAllStudents(AdminStudentSearchRequestDTO request) {
        AdminStudentSearchRequestDTO working = normalizeSearchRequest(request);
        AdminStudentSearchCriteriaDTO criteria = toCriteria(working);
        Page<Student> page = studentManagementRepository.search(criteria, Pageable.unpaged());
        List<Student> students = page.getContent();
        List<List<?>> rows = new ArrayList<>();
        for (Student student : students) {
            List<Object> row = new ArrayList<>();
            row.add(student.getId());
            row.add(student.getFirstName());
            row.add(student.getLastName());
            row.add(student.getEmail());
            row.add(student.getPhone());
            row.add(student.isVerified());
            row.add(student.getCreatedDate());
            row.add(student.getLastModifiedDate());
            rows.add(row);
        }

        List<ExcelExportPort.Column> columns = List.of(
                ExcelExportPort.Column.builder().header("ID").build(),
                ExcelExportPort.Column.builder().header("First Name").build(),
                ExcelExportPort.Column.builder().header("Last Name").build(),
                ExcelExportPort.Column.builder().header("Email").build(),
                ExcelExportPort.Column.builder().header("Phone").build(),
                ExcelExportPort.Column.builder().header("Verified").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Created Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Last Modified Date").type(ExcelExportPort.ColumnType.DATE_TIME).build()
        );
        ExcelExportPort.ExcelExportRequest exportRequest = ExcelExportPort.ExcelExportRequest.builder()
                .fileName("students")
                .sheetName("Students")
                .title("Báo cáo học viên")
                .companyName("Edufy")
                .reportPeriod("Tất cả học viên")
                .columns(columns)
                .rows(rows)
                .build();
        return excelExportPort.exportStudentList(exportRequest);
    }

    private AdminStudentSearchRequestDTO normalizeSearchRequest(AdminStudentSearchRequestDTO request) {
        AdminStudentSearchRequestDTO working = request != null ? request : new AdminStudentSearchRequestDTO();
        if (working.getPage() == null) {
            working.setPage(0);
        }
        if (working.getSize() == null) {
            working.setSize(20);
        }
        if (!StringUtils.hasText(working.getSort())) {
            working.setSort("createdDate,desc");
        }
        return working;
    }

    private Pageable buildPageable(AdminStudentSearchRequestDTO request) {
        int page = Math.max(0, request.getPage());
        int size = Math.max(1, Math.min(request.getSize(), 200));
        return PageRequest.of(page, size, parseSort(request.getSort()));
    }

    private Sort parseSort(String sortParam) {
        if (!StringUtils.hasText(sortParam)) {
            return Sort.by(Sort.Order.desc("createdDate"));
        }
        String[] parts = sortParam.split(",");
        String property = parts[0].trim().toLowerCase();
        String sortField = SORT_FIELDS.getOrDefault(property, "createdDate");
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, sortField));
    }

    private AdminStudentSearchCriteriaDTO toCriteria(AdminStudentSearchRequestDTO request) {
        return AdminStudentSearchCriteriaDTO.builder()
                .adminCriteria(AdminSearchDTO.builder()
                        .keyword(request.getSearch())
                        .createdFrom(toInstant(request.getCreatedFrom()))
                        .createdTo(toInstant(request.getCreatedTo()))
                        .lastActiveFrom(toInstant(request.getLastActiveFrom()))
                        .lastActiveTo(toInstant(request.getLastActiveTo()))
                        .minTotalSpent(request.getMinTotalSpent())
                        .maxTotalSpent(request.getMaxTotalSpent())
                        .minCompletedSessions(request.getMinCompletedSessions())
                        .maxCompletedSessions(request.getMaxCompletedSessions())
                        .verified(request.getVerified())
                        .build())
                .statuses(request.getStatuses() == null ? Set.of() : request.getStatuses())
                .vip(request.getVip())
                .highRisk(request.getHighRisk())
                .locked(request.getLocked())
                .build();
    }

    private Instant toInstant(OffsetDateTime offsetDateTime) {
        return offsetDateTime != null ? offsetDateTime.toInstant() : null;
    }

    private AdminStudentSummaryView toSummaryView(Student student) {
        if (student == null) {
            return null;
        }
        return AdminStudentSummaryView.builder()
                .id(student.getId())
                .username(student.getUsername())
                .email(student.getEmail())
                .firstName(student.getFirstName())
                .lastName(student.getLastName())
                .phone(student.getPhone())
                .avatar(student.getAvatar())
                .dateOfBirth(student.getDateOfBirth())
                .verified(student.isVerified())
                .status(toStatus(student))
                .vip(false)
                .highRisk(false)
                .locked(false)
                .createdDate(student.getCreatedDate())
                .lastModifiedDate(student.getLastModifiedDate())
                .build();
    }

    private AdminStudentDetailViewDTO toDetailView(Student student, StudentMetricsDTO metrics) {
        AdminStudentSummaryView summary = toSummaryView(student);
        return AdminStudentDetailViewDTO.builder()
                .id(summary != null ? summary.getId() : null)
                .username(summary != null ? summary.getUsername() : null)
                .email(summary != null ? summary.getEmail() : null)
                .firstName(summary != null ? summary.getFirstName() : null)
                .lastName(summary != null ? summary.getLastName() : null)
                .phone(summary != null ? summary.getPhone() : null)
                .avatar(summary != null ? summary.getAvatar() : null)
                .dateOfBirth(summary != null ? summary.getDateOfBirth() : null)
                .verified(summary != null && summary.isVerified())
                .vip(summary != null && summary.isVip())
                .highRisk(summary != null && summary.isHighRisk())
                .locked(summary != null && summary.isLocked())
                .status(summary != null ? summary.getStatus() : null)
                .createdDate(summary != null ? summary.getCreatedDate() : null)
                .lastModifiedDate(summary != null ? summary.getLastModifiedDate() : null)
                .metrics(toMetricsView(metrics))
                .build();
    }

    private StudentMetricsViewDTO toMetricsView(StudentMetricsDTO metrics) {
        if (metrics == null) {
            return null;
        }
        return StudentMetricsViewDTO.builder()
                .totalSessions(metrics.getTotalSessions())
                .completedSessions(metrics.getCompletedSessions())
                .upcomingSessions(metrics.getUpcomingSessions())
                .cancelledSessions(metrics.getCancelledSessions())
                .cancellationRate(metrics.getCancellationRate())
                .tutorsEngaged(metrics.getTutorsEngaged())
                .favouriteTutors(metrics.getFavouriteTutors())
                .totalSpent(metrics.getTotalSpent())
                .refundedAmount(metrics.getRefundedAmount())
                .averageSessionPrice(metrics.getAverageSessionPrice())
                .lastSessionDate(metrics.getLastSessionDate())
                .build();
    }

    private Student applyStatusUpdate(StudentStatusUpdateCommandDTO command) {
        Student student = getStudentOrThrow(command.getStudentId());
        StudentAdminStatusDTO status = command.getStatus();
        if (status == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Trạng thái là bắt buộc", HttpStatus.BAD_REQUEST);
        }
        AdminStatusChange statusChange = AdminStatusChange.builder()
                .changedBy(command.getChangedBy())
                .previousStatus(Boolean.toString(student.isVerified()))
                .newStatus(status.name())
                .reason(command.getReason())
                .changedAt(command.getChangedAt() != null ? command.getChangedAt() : Instant.now())
                .build();
        student.updateVerified(status == StudentAdminStatusDTO.VERIFIED, statusChange);
        studentUserRepository.save(student);
        publishStudentEvents(student);
        return student;
    }

    private Student applyProfileUpdate(StudentProfileUpdateCommandDTO command) {
        Student student = getStudentOrThrow(command.getStudentId());
        Map<String, Object> changedFields = new HashMap<>();
        if (command.getFirstName() != null) {
            student.setFirstName(command.getFirstName());
            changedFields.put("firstName", command.getFirstName());
        }
        if (command.getLastName() != null) {
            student.setLastName(command.getLastName());
            changedFields.put("lastName", command.getLastName());
        }
        if (command.getPhone() != null) {
            student.setPhone(command.getPhone());
            changedFields.put("phone", command.getPhone());
        }
        if (command.getAvatar() != null) {
            student.setAvatar(command.getAvatar());
            changedFields.put("avatar", command.getAvatar());
        }
        if (command.getDateOfBirth() != null) {
            student.setDateOfBirth(command.getDateOfBirth());
            changedFields.put("dateOfBirth", command.getDateOfBirth());
        }
        if (command.getVerified() != null) {
            student.setVerified(command.getVerified());
            changedFields.put("verified", command.getVerified());
        }
        if (!changedFields.isEmpty()) {
            AdminProfileUpdate profileUpdate = AdminProfileUpdate.builder()
                    .updatedBy(command.getUpdatedBy())
                    .note(command.getNote())
                    .changedFields(changedFields)
                    .updatedAt(Instant.now())
                    .build();
            student.recordProfileUpdate(profileUpdate);
        }
        studentUserRepository.save(student);
        publishStudentEvents(student);
        return student;
    }

    private Student applyFlagUpdate(StudentAdminActionCommandDTO command, String field) {
        Student student = getStudentOrThrow(command.getStudentId());
        student.recordProfileUpdate(buildActionProfileUpdate(command, field));
        studentUserRepository.save(student);
        publishStudentEvents(student);
        return student;
    }

    private Student applyLockChange(StudentAdminActionCommandDTO command, String previous, String current) {
        Student student = getStudentOrThrow(command.getStudentId());
        student.recordProfileUpdate(buildActionProfileUpdate(command, "locked"));
        student.applyStatusChange(AdminStatusChange.builder()
                .changedBy(command.getPerformedBy())
                .previousStatus(previous)
                .newStatus(current)
                .reason(command.getNote())
                .changedAt(Instant.now())
                .build());
        studentUserRepository.save(student);
        publishStudentEvents(student);
        return student;
    }

    private StudentAdminStatusDTO toStatus(Student student) {
        if (student == null) {
            return StudentAdminStatusDTO.PENDING;
        }
        return student.isVerified() ? StudentAdminStatusDTO.VERIFIED : StudentAdminStatusDTO.PENDING;
    }

    private StudentAdminActionCommandDTO buildFlagCommand(String studentId, StudentFlagUpdateRequestDTO request,
                                                          boolean defaultEnabled, String action) {
        boolean enabled = resolveEnabled(request, defaultEnabled);
        return StudentAdminActionCommandDTO.builder()
                .studentId(studentId)
                .action(action)
                .enabled(enabled)
                .performedBy(request != null ? request.getPerformedBy() : null)
                .note(request != null ? request.getNote() : null)
                .build();
    }

    private boolean resolveEnabled(StudentFlagUpdateRequestDTO request, boolean defaultEnabled) {
        if (request == null || request.getEnabled() == null) {
            return defaultEnabled;
        }
        return request.getEnabled();
    }

    private Student getStudentOrThrow(String studentId) {
        return studentUserRepository.getUserById(studentId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Student not found",
                        HttpStatus.NOT_FOUND
                ));
    }

    private void publishStudentEvents(Student student) {
        notificationEmailPort.ifPresent(port -> {
            StudentDomainEventHandler handler = new StudentDomainEventHandler(port);
            student.getDomainEvents().forEach(handler::publish);
        });
        student.clearDomainEvents();
    }

    private AdminProfileUpdate buildActionProfileUpdate(StudentAdminActionCommandDTO command, String field) {
        Map<String, Object> changedFields = new HashMap<>();
        changedFields.put(field, command.getEnabled());
        return AdminProfileUpdate.builder()
                .updatedBy(command.getPerformedBy())
                .note(command.getNote())
                .changedFields(changedFields)
                .updatedAt(Instant.now())
                .build();
    }

    private StudentMetricsDTO fetchStudentMetrics(String studentId) {
        try {
            Object[] sessionRow = studentMetricsRepository.getSessionMetrics(studentId);
            Object[] amountRow = studentMetricsRepository.getAmountMetrics(studentId);
            Long favouriteCount = studentMetricsRepository.getFavouriteCount(studentId);
            long totalSessions = toLong(sessionRow, 0);
            long cancelledSessions = toLong(sessionRow, 3);
            double cancellationRate = totalSessions == 0 ? 0D : (double) cancelledSessions / totalSessions;
            return StudentMetricsDTO.builder()
                    .totalSessions(totalSessions)
                    .completedSessions(toLong(sessionRow, 1))
                    .upcomingSessions(toLong(sessionRow, 2))
                    .cancelledSessions(cancelledSessions)
                    .cancellationRate(cancellationRate)
                    .tutorsEngaged(toLong(sessionRow, 4))
                    .lastSessionDate(toLocalDate(sessionRow, 5))
                    .totalSpent(toBigDecimal(amountRow, 0))
                    .refundedAmount(toBigDecimal(amountRow, 1))
                    .averageSessionPrice(toBigDecimal(amountRow, 2))
                    .favouriteTutors(favouriteCount == null ? 0L : favouriteCount)
                    .build();
        } catch (Exception ex) {
            log.warn("Failed to load student metrics for {}", studentId, ex);
            return StudentMetricsDTO.builder()
                    .totalSpent(BigDecimal.ZERO)
                    .refundedAmount(BigDecimal.ZERO)
                    .averageSessionPrice(BigDecimal.ZERO)
                    .build();
        }
    }

    private long toLong(Object[] row, int index) {
        if (row == null || row.length <= index) {
            return 0L;
        }
        Object value = row[index];
        if (value == null) {
            return 0L;
        }
        if (value instanceof Number number) {
            return number.longValue();
        }
        return Long.parseLong(value.toString());
    }

    private LocalDate toLocalDate(Object[] row, int index) {
        if (row == null || row.length <= index) {
            return null;
        }
        Object value = row[index];
        if (value == null) {
            return null;
        }
        if (value instanceof java.sql.Date sqlDate) {
            return sqlDate.toLocalDate();
        }
        if (value instanceof java.sql.Timestamp ts) {
            return ts.toLocalDateTime().toLocalDate();
        }
        if (value instanceof LocalDate localDate) {
            return localDate;
        }
        return LocalDate.parse(value.toString());
    }

    private BigDecimal toBigDecimal(Object[] row, int index) {
        if (row == null || row.length <= index) {
            return BigDecimal.ZERO;
        }
        Object value = row[index];
        if (value == null) {
            return BigDecimal.ZERO;
        }
        if (value instanceof BigDecimal bigDecimal) {
            return bigDecimal;
        }
        if (value instanceof Number number) {
            return new BigDecimal(number.toString());
        }
        return new BigDecimal(value.toString());
    }
}
