package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.domain.SubscriptionPlan;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.domain.TutorSubject;
import com.vn.edufy.business.domain.admin.AdminProfileUpdate;
import com.vn.edufy.business.domain.admin.AdminStatusChange;
import com.vn.edufy.business.dto.admin.AdminSearchDTO;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorDetailView;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSearchCriteria;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSearchRequest;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSubjectView;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSubscriptionPlanView;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSubscriptionView;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSummaryView;
import com.vn.edufy.business.dto.tutor.admin.TutorMetrics;
import com.vn.edufy.business.dto.tutor.admin.TutorMetricsView;
import com.vn.edufy.business.dto.tutor.admin.TutorProfileUpdateCommand;
import com.vn.edufy.business.dto.tutor.admin.TutorProfileUpdateRequest;
import com.vn.edufy.business.dto.tutor.admin.TutorStatusUpdateCommand;
import com.vn.edufy.business.dto.tutor.admin.TutorStatusUpdateRequest;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.port.NotificationEmailPort;
import com.vn.edufy.business.repository.SubjectRepository;
import com.vn.edufy.business.repository.SubscriptionRepository;
import com.vn.edufy.business.repository.TutorAdminRepository;
import com.vn.edufy.business.repository.TutorManagementRepository;
import com.vn.edufy.business.repository.TutorMetricsRepository;
import com.vn.edufy.business.repository.TutorSubjectRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.TutorManagementService;
import com.vn.edufy.business.service.handler.TutorDomainEventHandler;
import com.vn.edufy.common.enums.tutor.Status;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TutorManagementServiceImpl implements TutorManagementService {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "createddate", "createdDate",
            "lastmodifieddate", "lastModifiedDate",
            "firstname", "firstName",
            "status", "status",
            "averagerating", "averageRating",
            "subscriptionboostweight", "subscriptionBoostWeight"
    );

    private final TutorManagementRepository tutorManagementRepository;
    private final TutorSubjectRepository tutorSubjectRepository;
    private final SubjectRepository subjectRepository;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;
    private final TutorMetricsRepository tutorMetricsRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final TutorAdminRepository tutorAdminRepository;
    private final UserRepository<Tutor> userTutorRepository;
    private final ExcelExportPort excelExportPort;
    private final Optional<NotificationEmailPort> notificationEmailPort;

    @Override
    public Page<AdminTutorSummaryView> search(AdminTutorSearchRequest request) {
        AdminTutorSearchRequest working = normalizeSearchRequest(request);
        Pageable pageable = buildPageable(working);
        AdminTutorSearchCriteria criteria = toCriteria(working);
        Page<Tutor> tutorPage = tutorManagementRepository.search(criteria, pageable);
        if (tutorPage.isEmpty()) {
            return Page.empty(pageable);
        }
        Set<String> tutorIds = tutorPage.getContent().stream()
                .map(Tutor::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<String, List<Subject>> subjectsByTutor = loadSubjects(tutorIds);
        Map<String, TutorSubscription> subscriptionByTutor = loadSubscriptions(tutorIds);

        List<AdminTutorSummaryView> summaries = tutorPage.getContent().stream()
                .map(tutor -> toSummaryView(
                        tutor,
                        subjectsByTutor.getOrDefault(tutor.getId(), Collections.emptyList()),
                        subscriptionByTutor.get(tutor.getId())
                ))
                .toList();
        return new PageImpl<>(summaries, pageable, tutorPage.getTotalElements());
    }

    @Override
    public AdminTutorDetailView getDetail(String tutorId) {
        Tutor tutor = getTutorOrThrow(tutorId);
        Map<String, List<Subject>> subjects = loadSubjects(Set.of(tutorId));
        TutorSubscription currentSubscription = tutorSubscriptionRepository.findCurrentByTutorId(tutorId).orElse(null);
        SubscriptionPlan plan = currentSubscription == null
                ? null
                : subscriptionRepository.getSubscriptionPlanById(currentSubscription.getPlanId()).orElse(null);
        return toDetailView(
                tutor,
                subjects.getOrDefault(tutorId, Collections.emptyList()),
                currentSubscription,
                plan,
                fetchTutorMetrics(tutorId)
        );
    }

    @Override
    public AdminTutorDetailView updateStatus(String tutorId, TutorStatusUpdateRequest request) {
        TutorStatusUpdateCommand command = TutorStatusUpdateCommand.builder()
                .tutorId(tutorId)
                .status(request != null ? request.getStatus() : null)
                .bannedUntil(request != null ? request.getBannedUntil() : null)
                .reason(request != null ? request.getReason() : null)
                .changedBy(request != null ? request.getChangedBy() : null)
                .changedAt(request != null ? request.getChangedAt() : null)
                .build();
        if (command.getStatus() == null) {
            throw new BusinessException(400, "Status is required", HttpStatus.BAD_REQUEST);
        }
        Tutor tutor = getTutorOrThrow(command.getTutorId());
        Status newStatus = command.getStatus();
        AdminStatusChange statusChange = AdminStatusChange.builder()
                .changedBy(command.getChangedBy())
                .previousStatus(tutor.getStatus() != null ? tutor.getStatus().name() : null)
                .newStatus(newStatus.name())
                .reason(command.getReason())
                .changedAt(command.getChangedAt() != null ? command.getChangedAt() : Instant.now())
                .build();
        tutor.updateStatus(newStatus, statusChange);
        if (newStatus == Status.BANNED) {
            Instant bannedUntil = command.getBannedUntil();
            if (bannedUntil == null) {
                throw new BusinessException(400, "bannedUntil must be provided when banning a tutor",
                        HttpStatus.BAD_REQUEST);
            }
            if (bannedUntil.isBefore(Instant.now())) {
                throw new BusinessException(400, "bannedUntil must be in the future",
                        HttpStatus.BAD_REQUEST);
            }
            tutor.setBannedUntil(bannedUntil);
        } else {
            tutor.setBannedUntil(null);
        }
        tutorAdminRepository.save(tutor);
        publishTutorEvents(tutor);
        return getDetail(command.getTutorId());
    }

    @Override
    public AdminTutorDetailView updateProfile(String tutorId, TutorProfileUpdateRequest request) {
        TutorProfileUpdateCommand command = TutorProfileUpdateCommand.builder()
                .tutorId(tutorId)
                .firstName(request != null ? request.getFirstName() : null)
                .lastName(request != null ? request.getLastName() : null)
                .dateOfBirth(request != null ? request.getDateOfBirth() : null)
                .gender(request != null ? request.getGender() : null)
                .phoneNumber(request != null ? request.getPhoneNumber() : null)
                .address(request != null ? request.getAddress() : null)
                .description(request != null ? request.getDescription() : null)
                .avatar(request != null ? request.getAvatar() : null)
                .cvUrl(request != null ? request.getCvUrl() : null)
                .verified(request != null ? request.getVerified() : null)
                .updatedBy(request != null ? request.getUpdatedBy() : null)
                .note(request != null ? request.getNote() : null)
                .build();
        if (command.getTutorId() == null || command.getTutorId().isBlank()) {
            throw new BusinessException(400, "Tutor id is required", HttpStatus.BAD_REQUEST);
        }
        Tutor tutor = getTutorOrThrow(command.getTutorId());
        Map<String, Object> changedFields = applyProfileUpdates(tutor, command);
        if (!changedFields.isEmpty()) {
            AdminProfileUpdate profileUpdate = AdminProfileUpdate.builder()
                    .updatedBy(command.getUpdatedBy())
                    .note(command.getNote())
                    .changedFields(changedFields)
                    .updatedAt(Instant.now())
                    .build();
            tutor.recordProfileUpdate(profileUpdate);
        }
        tutorAdminRepository.save(tutor);
        publishTutorEvents(tutor);
        return getDetail(command.getTutorId());
    }

    @Override
    public byte[] exportAllTutors(AdminTutorSearchRequest request) {
        AdminTutorSearchCriteria criteria = toCriteria(normalizeSearchRequest(request));
        Page<Tutor> tutorPage = tutorManagementRepository.search(criteria, Pageable.unpaged());
        List<Tutor> tutors = tutorPage.getContent();
        List<List<Object>> rows = tutors.stream()
                .map(tutor -> {
                    List<Object> row = new java.util.ArrayList<>();
                    row.add(tutor.getId());
                    row.add(tutor.getFirstName());
                    row.add(tutor.getLastName());
                    row.add(tutor.getEmail());
                    row.add(tutor.getPhoneNumber());
                    row.add(tutor.getStatus() != null ? tutor.getStatus().name() : null);
                    row.add(tutor.isVerified());
                    row.add(tutor.getCreatedDate());
                    row.add(tutor.getLastModifiedDate());
                    row.add(tutor.getSubscriptionBoostWeight());
                    row.add(tutor.getAverageRating());
                    row.add(tutor.getReviewCount());
                    return row;
                })
                .toList();

        List<ExcelExportPort.Column> columns = List.of(
                ExcelExportPort.Column.builder().header("ID").build(),
                ExcelExportPort.Column.builder().header("First Name").build(),
                ExcelExportPort.Column.builder().header("Last Name").build(),
                ExcelExportPort.Column.builder().header("Email").build(),
                ExcelExportPort.Column.builder().header("Phone").build(),
                ExcelExportPort.Column.builder().header("Status").build(),
                ExcelExportPort.Column.builder().header("Verified").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Created Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Last Modified Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Boost Weight").build(),
                ExcelExportPort.Column.builder().header("Average Rating").type(ExcelExportPort.ColumnType.NUMBER).build(),
                ExcelExportPort.Column.builder().header("Review Count").type(ExcelExportPort.ColumnType.INTEGER).build()
        );
        ExcelExportPort.ExcelExportRequest exportRequest = ExcelExportPort.ExcelExportRequest.builder()
                .fileName("tutors")
                .sheetName("Tutors")
                .title("Báo cáo gia sư")
                .companyName("Edufy")
                .reportPeriod("Danh sách gia sư")
                .columns(columns)
                .rows(new java.util.ArrayList<>(rows))
                .build();
        return excelExportPort.exportTutorList(exportRequest);
    }

    private AdminTutorSearchRequest normalizeSearchRequest(AdminTutorSearchRequest request) {
        AdminTutorSearchRequest working = request != null ? request : new AdminTutorSearchRequest();
        if (working.getPage() == null || working.getPage() < 0) {
            working.setPage(0);
        }
        if (working.getSize() == null || working.getSize() < 1) {
            working.setSize(20);
        } else if (working.getSize() > 200) {
            working.setSize(200);
        }
        if (working.getSort() == null || working.getSort().isBlank()) {
            working.setSort("createdDate,desc");
        }
        return working;
    }

    private Pageable buildPageable(AdminTutorSearchRequest request) {
        return PageRequest.of(request.getPage(), request.getSize(), parseSort(request.getSort()));
    }

    private Sort parseSort(String sortParam) {
        if (sortParam == null || sortParam.isBlank()) {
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

    private AdminTutorSearchCriteria toCriteria(AdminTutorSearchRequest request) {
        return AdminTutorSearchCriteria.builder()
                .adminCriteria(AdminSearchDTO.builder()
                        .keyword(request.getSearch())
                        .createdFrom(request.getCreatedFrom() != null ? request.getCreatedFrom().toInstant() : null)
                        .createdTo(request.getCreatedTo() != null ? request.getCreatedTo().toInstant() : null)
                        .verified(request.getVerified())
                        .build())
                .ratingFrom(request.getRatingFrom())
                .ratingTo(request.getRatingTo())
                .hasActiveSubscription(request.getHasActiveSubscription())
                .banned(request.getBanned())
                .statuses(request.getStatuses() == null ? Set.of() : request.getStatuses())
                .subjectIds(request.getSubjectIds() == null ? Set.of() : request.getSubjectIds())
                .subscriptionStatuses(request.getSubscriptionStatuses() == null ? Set.of() : request.getSubscriptionStatuses())
                .planIds(request.getPlanIds() == null ? Set.of() : request.getPlanIds())
                .build();
    }

    private AdminTutorSummaryView toSummaryView(Tutor tutor,
                                                List<Subject> subjects,
                                                TutorSubscription currentSubscription) {
        AdminTutorSummaryView view = new AdminTutorSummaryView();
        view.setId(tutor.getId());
        view.setUsername(tutor.getUsername());
        view.setEmail(tutor.getEmail());
        view.setFirstName(tutor.getFirstName());
        view.setLastName(tutor.getLastName());
        view.setPhoneNumber(tutor.getPhoneNumber());
        view.setAddress(tutor.getAddress());
        view.setGender(tutor.getGender());
        view.setStatus(tutor.getStatus());
        view.setVerified(tutor.isVerified());
        view.setBannedUntil(tutor.getBannedUntil());
        view.setCreatedDate(tutor.getCreatedDate());
        view.setLastModifiedDate(tutor.getLastModifiedDate());
        view.setAverageRating(tutor.getAverageRating());
        view.setReviewCount(tutor.getReviewCount());
        view.setSubscriptionBoostWeight(tutor.getSubscriptionBoostWeight());
        view.setSubjects(toSubjectViews(subjects));
        view.setCurrentSubscription(toSubscriptionView(currentSubscription));
        return view;
    }

    private AdminTutorDetailView toDetailView(Tutor tutor,
                                              List<Subject> subjects,
                                              TutorSubscription currentSubscription,
                                              SubscriptionPlan plan,
                                              TutorMetrics metrics) {
        AdminTutorDetailView view = new AdminTutorDetailView();
        AdminTutorSummaryView summary = toSummaryView(tutor, subjects, currentSubscription);
        view.setId(summary.getId());
        view.setUsername(summary.getUsername());
        view.setEmail(summary.getEmail());
        view.setFirstName(summary.getFirstName());
        view.setLastName(summary.getLastName());
        view.setPhoneNumber(summary.getPhoneNumber());
        view.setAddress(summary.getAddress());
        view.setGender(summary.getGender());
        view.setStatus(summary.getStatus());
        view.setVerified(summary.isVerified());
        view.setBannedUntil(summary.getBannedUntil());
        view.setCreatedDate(summary.getCreatedDate());
        view.setLastModifiedDate(summary.getLastModifiedDate());
        view.setAverageRating(summary.getAverageRating());
        view.setReviewCount(summary.getReviewCount());
        view.setSubscriptionBoostWeight(summary.getSubscriptionBoostWeight());
        view.setSubjects(summary.getSubjects());
        view.setCurrentSubscription(summary.getCurrentSubscription());
        view.setHasSubscription(summary.getCurrentSubscription() != null);
        view.setDateOfBirth(tutor.getDateOfBirth());
        view.setDescription(tutor.getDescription());
        view.setAvatar(tutor.getAvatar());
        view.setCvUrl(tutor.getCvUrl());
        view.setCurrentPlan(toPlanView(plan));
        view.setMetrics(toMetricsView(metrics));
        return view;
    }

    private List<AdminTutorSubjectView> toSubjectViews(List<Subject> subjects) {
        if (subjects == null || subjects.isEmpty()) {
            return List.of();
        }
        return subjects.stream()
                .filter(Objects::nonNull)
                .map(sub -> new AdminTutorSubjectView(sub.getId(), sub.getName(), sub.getTitle()))
                .toList();
    }

    private AdminTutorSubscriptionView toSubscriptionView(TutorSubscription subscription) {
        if (subscription == null) {
            return null;
        }
        AdminTutorSubscriptionView view = new AdminTutorSubscriptionView();
        view.setId(subscription.getId());
        view.setPlanId(subscription.getPlanId());
        view.setStatus(subscription.getStatus());
        view.setStartAt(subscription.getStartAt());
        view.setEndAt(subscription.getEndAt());
        view.setRefundDeadlineAt(subscription.getRefundDeadlineAt());
        view.setDurationMonthsSnapshot(subscription.getDurationMonthsSnapshot());
        view.setWeeklySessionCapSnapshot(subscription.getWeeklySessionCapSnapshot());
        view.setBoostWeightSnapshot(subscription.getBoostWeightSnapshot());
        view.setPriceSnapshot(subscription.getPriceSnapshot());
        return view;
    }

    private AdminTutorSubscriptionPlanView toPlanView(SubscriptionPlan plan) {
        if (plan == null) {
            return null;
        }
        AdminTutorSubscriptionPlanView view = new AdminTutorSubscriptionPlanView();
        view.setId(plan.getId());
        view.setCode(plan.getCode());
        view.setName(plan.getName());
        view.setDescription(plan.getDescription());
        view.setDurationMonths(plan.getDurationMonths());
        view.setWeeklyMaxSessions(plan.getWeeklyMaxSessions());
        view.setSearchBoostWeight(plan.getSearchBoostWeight());
        view.setRefundEligibilityDays(plan.getRefundEligibilityDays());
        view.setRefundAmountType(plan.getRefundAmountType());
        view.setRefundAmountValue(plan.getRefundAmountValue());
        view.setDepositAmount(plan.getDepositAmount());
        return view;
    }

    private TutorMetricsView toMetricsView(TutorMetrics metrics) {
        if (metrics == null) {
            return null;
        }
        return TutorMetricsView.builder()
                .totalSessions(metrics.getTotalSessions())
                .completedSessions(metrics.getCompletedSessions())
                .upcomingSessions(metrics.getUpcomingSessions())
                .cancelledSessions(metrics.getCancelledSessions())
                .cancellationRate(metrics.getCancellationRate())
                .totalStudents(metrics.getTotalStudents())
                .favouriteCount(metrics.getFavouriteCount())
                .totalRevenue(metrics.getTotalRevenue())
                .refundedAmount(metrics.getRefundedAmount())
                .averageSessionPrice(metrics.getAverageSessionPrice())
                .build();
    }

    private Map<String, List<Subject>> loadSubjects(Set<String> tutorIds) {
        if (tutorIds == null || tutorIds.isEmpty()) {
            return Collections.emptyMap();
        }
        List<TutorSubject> tutorSubjects = tutorSubjectRepository.getTutorSubjectsByTutorIds(tutorIds);
        if (tutorSubjects.isEmpty()) {
            return Collections.emptyMap();
        }
        Set<String> subjectIds = tutorSubjects.stream()
                .map(TutorSubject::getSubjectId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (subjectIds.isEmpty()) {
            return Collections.emptyMap();
        }
        Map<String, Subject> subjectMap = subjectRepository.getSubjectByIds(subjectIds).stream()
                .collect(Collectors.toMap(Subject::getId, Function.identity()));
        return tutorSubjects.stream()
                .collect(Collectors.groupingBy(TutorSubject::getTutorId,
                        Collectors.mapping(ts -> subjectMap.get(ts.getSubjectId()),
                                Collectors.filtering(Objects::nonNull, Collectors.toList()))));
    }

    private Map<String, TutorSubscription> loadSubscriptions(Set<String> tutorIds) {
        if (tutorIds == null || tutorIds.isEmpty()) {
            return Collections.emptyMap();
        }
        return tutorSubscriptionRepository.findCurrentByTutorIds(tutorIds).stream()
                .filter(ts -> ts.getTutorId() != null)
                .collect(Collectors.toMap(TutorSubscription::getTutorId, Function.identity(), (left, right) -> right));
    }

    private Tutor getTutorOrThrow(String tutorId) {
        return userTutorRepository.getUserById(tutorId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Tutor not found",
                        HttpStatus.NOT_FOUND
                ));
    }

    private Map<String, Object> applyProfileUpdates(Tutor tutor, TutorProfileUpdateCommand command) {
        Map<String, Object> changes = new HashMap<>();
        if (command.getFirstName() != null) {
            tutor.setFirstName(command.getFirstName());
            changes.put("firstName", command.getFirstName());
        }
        if (command.getLastName() != null) {
            tutor.setLastName(command.getLastName());
            changes.put("lastName", command.getLastName());
        }
        if (command.getDateOfBirth() != null) {
            tutor.setDateOfBirth(command.getDateOfBirth());
            changes.put("dateOfBirth", command.getDateOfBirth());
        }
        if (command.getGender() != null) {
            tutor.setGender(command.getGender());
            changes.put("gender", command.getGender());
        }
        if (command.getPhoneNumber() != null) {
            tutor.setPhoneNumber(command.getPhoneNumber());
            changes.put("phoneNumber", command.getPhoneNumber());
        }
        if (command.getAddress() != null) {
            tutor.setAddress(command.getAddress());
            changes.put("address", command.getAddress());
        }
        if (command.getDescription() != null) {
            tutor.setDescription(command.getDescription());
            changes.put("description", command.getDescription());
        }
        if (command.getAvatar() != null) {
            tutor.setAvatar(command.getAvatar());
            changes.put("avatar", command.getAvatar());
        }
        if (command.getCvUrl() != null) {
            tutor.setCvUrl(command.getCvUrl());
            changes.put("cvUrl", command.getCvUrl());
        }
        if (command.getVerified() != null) {
            tutor.setVerified(command.getVerified());
            changes.put("verified", command.getVerified());
        }
        return changes;
    }

    private void publishTutorEvents(Tutor tutor) {
        notificationEmailPort.ifPresent(port -> {
            TutorDomainEventHandler handler = new TutorDomainEventHandler(port);
            tutor.getDomainEvents().forEach(handler::publish);
        });
        tutor.clearDomainEvents();
    }

    private TutorMetrics fetchTutorMetrics(String tutorId) {
        Object[] sessionRow = tutorMetricsRepository.getSessionMetrics(tutorId);
        Object[] revenueRow = tutorMetricsRepository.getRevenueMetrics(tutorId);
        Long favouriteCount = tutorMetricsRepository.getFavouriteCount(tutorId);
        long totalSessions = toLong(sessionRow, 0);
        long cancelledSessions = toLong(sessionRow, 3);
        double cancellationRate = totalSessions == 0 ? 0D : (double) cancelledSessions / totalSessions;
        return TutorMetrics.builder()
                .totalSessions(totalSessions)
                .completedSessions(toLong(sessionRow, 1))
                .upcomingSessions(toLong(sessionRow, 2))
                .cancelledSessions(cancelledSessions)
                .cancellationRate(cancellationRate)
                .totalStudents(toLong(revenueRow, 3))
                .totalRevenue(toBigDecimal(revenueRow, 0))
                .refundedAmount(toBigDecimal(revenueRow, 1))
                .averageSessionPrice(toBigDecimal(revenueRow, 2))
                .favouriteCount(favouriteCount == null ? 0L : favouriteCount)
                .build();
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
