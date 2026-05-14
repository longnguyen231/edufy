package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Session;
import com.vn.edufy.business.dto.session.SessionFilterDTO;
import com.vn.edufy.business.dto.session.SessionTutorFilterDTO;
import com.vn.edufy.business.repository.SessionRepository;
import com.vn.edufy.common.enums.session.Status;
import com.vn.edufy.infrastructure.entity.SessionSql;
import com.vn.edufy.infrastructure.jpa.SessionRepositorySql;
import com.vn.edufy.infrastructure.mapper.SessionSqlMapper;
import com.vn.edufy.infrastructure.specification.SessionSpecification;
import com.vn.edufy.infrastructure.projection.TutorPayrollProjection;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Repository
@Slf4j
@RequiredArgsConstructor
public class SessionRepositoryImpl implements SessionRepository {
    private final SessionRepositorySql sessionRepositorySql;
    private final SessionSqlMapper sessionSqlMapper;

    @Override
    public List<Session> findByTutorId(String tutorId) {
        return sessionRepositorySql.findByTutorId(tutorId)
                .stream().map(sessionSqlMapper::from).toList();
    }

    @Override
    public void save(Session session) {
        sessionRepositorySql.save(sessionSqlMapper.to(session));
    }

    @Override
    public Session findSessionById(String id) {
        return sessionSqlMapper.from(sessionRepositorySql.findSessionById(id));
    }

    @Override
    public Optional<Session> findSessionByIDAndCreatedBy(String id, String createdBy) {
        return sessionRepositorySql.findSessionByIDAndCreatedBy(id, createdBy)
                .map(sessionSqlMapper::from);
    }

    @Override
    public long countByTutorAndDateRangeExcludingStatuses(String tutorId, LocalDate startDate, LocalDate endDate, Set<Status> excludedStatuses) {
        return sessionRepositorySql.countActiveSessionsInDateRange(tutorId, startDate, endDate, excludedStatuses);
    }

    @Override
    public long countCompletedSessions(String tutorId, LocalDate startDate, LocalDate endDate) {
        return sessionRepositorySql.countCompletedSessions(tutorId, startDate, endDate);
    }

    @Override
    public void saveAll(List<Session> sessions) {
        sessionRepositorySql.saveAll(sessions.stream()
                .map(sessionSqlMapper::to).toList());
    }

    @Override
    public List<Session> findSessionByIds(Set<String> sessionIds) {
        return sessionRepositorySql.findSessionByIds(sessionIds)
                .stream().map(sessionSqlMapper::from).toList();
    }

    @Override
    public List<Session> findByStudentAndDates(String studentId, Set<LocalDate> dates) {
        return sessionRepositorySql.findByStudentAndDates(studentId, dates)
                .stream().map(sessionSqlMapper::from).toList();
    }
    @Override
    public List<Session> findSessionsWithRejectedOrNoRefundByStudentId(String studentId) {
        return sessionRepositorySql.findSessionsWithRejectedOrNoRefundByStudentId(
                        studentId,
                        com.vn.edufy.common.enums.refund.Status.REJECTED
                )
                .stream().map(sessionSqlMapper::from).toList();
    }

    @Override
    public Page<Session> findSessionStudentById(Pageable pageable, SessionFilterDTO filter, String studentId) {
        Specification<SessionSql> spec = SessionSpecification.buildSpecificationStudent(filter, studentId);
        Sort sort = Sort.by(Sort.Order.desc("date"))
                .and(Sort.by(Sort.Order.asc("startHour")))
                .and(Sort.by(Sort.Order.asc("endHour")));
        Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
        return sessionRepositorySql.findAll(spec, sortedPageable)
                .map(sessionSqlMapper::from);
    }

    @Override
    public boolean existsOverlappingSession(LocalDate date, String tutorId, LocalTime startHour, LocalTime endHour) {
        return sessionRepositorySql.existsOverlappingSession(date, tutorId, startHour, endHour);
    }

    @Override
    public Page<Session> findSessionTutorById(Pageable pageable, SessionFilterDTO filter, String tutorId) {
        Specification<SessionSql> spec = SessionSpecification.buildSpecificationTutor(filter, tutorId);
        Sort sort = Sort.by(Sort.Order.desc("date"))
                .and(Sort.by(Sort.Order.asc("startHour")))
                .and(Sort.by(Sort.Order.asc("endHour")));
        Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
        return sessionRepositorySql.findAll(spec, sortedPageable)
                .map(sessionSqlMapper::from);
    }

    @Override
    public Page<Session> findWeeklySessionsByTutorId(Pageable pageable, SessionTutorFilterDTO filter, String tutorId,
                                                     Instant startInstant, Instant endInstant) {
        Specification<SessionSql> spec = SessionSpecification.buildSpecificationTutor(filter, tutorId)
                .and(SessionSpecification.filterByHoldOrNullStatus())
                .and(SessionSpecification.filterFromInstant(startInstant))
                .and(SessionSpecification.filterUntilInstant(endInstant));
        Sort sort = Sort.by(Sort.Order.asc("date"))
                .and(Sort.by(Sort.Order.asc("startHour")))
                .and(Sort.by(Sort.Order.asc("endHour")));
        Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
        return sessionRepositorySql.findAll(spec, sortedPageable)
                .map(sessionSqlMapper::from);
    }

    @Override
    public Page<Session> findByStatusAndIsDeletedFalse(Status status, Pageable pageable) {
        return sessionRepositorySql.findByStatusAndIsDeletedFalse(status, pageable)
                .map(sessionSqlMapper::from);
    }

    @Override
    public List<Session> findSessionByStatus(List<Status> statuses, LocalDate currentDate, LocalTime currentTime) {
        return sessionRepositorySql.findSessionByStatus(statuses, currentDate, currentTime)
                .stream().map(sessionSqlMapper::from).toList();
    }

    @Override
    public List<Session> findSessionsByMonthAndStatus(String tutorId, int month, int year, Status status) {
        return sessionRepositorySql.findSessionsByMonthAndStatus(tutorId, month, year, status)
                .stream().map(sessionSqlMapper::from).toList();
    }

    @Override
    public Page<Session> findPayrollSessions(Pageable pageable, SessionFilterDTO filter, Set<String> sessionIds) {
        if (sessionIds == null || sessionIds.isEmpty()) {
            return Page.empty(pageable);
        }
        Specification<SessionSql> spec = SessionSpecification.buildSpecificationForPayroll(filter, sessionIds);
        Sort sort = Sort.by(Sort.Order.desc("date"))
                .and(Sort.by(Sort.Order.asc("startHour")))
                .and(Sort.by(Sort.Order.asc("endHour")));
        Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
        return sessionRepositorySql.findAll(spec, sortedPageable)
                .map(sessionSqlMapper::from);
    }
    @Override
    public long countAll() {
        return sessionRepositorySql.countAllActive();
    }

    @Override
    public long countByStatuses(Set<Status> statuses) {
        if (statuses == null || statuses.isEmpty()) {
            return 0;
        }
        return sessionRepositorySql.countByStatuses(statuses);
    }

    @Override
    public long countByConfirm(boolean confirmed) {
        return sessionRepositorySql.countByConfirm(confirmed);
    }

    @Override
    public java.math.BigDecimal sumPriceByStatusesAndDateRange(Set<Status> statuses, LocalDate from, LocalDate to) {
        if (statuses == null || statuses.isEmpty() || from == null || to == null) {
            return java.math.BigDecimal.ZERO;
        }
        return sessionRepositorySql.sumPriceByStatusesAndDateRange(statuses, from, to);
    }

    @Override
    public List<Session> findByTutorAndMonth(String tutorId, int month, int year) {
        return sessionRepositorySql.findByTutorAndMonth(tutorId, month, year)
                .stream().map(sessionSqlMapper::from).toList();
    }

    @Override
    public Map<String, BigDecimal> sumCompletedSessionPriceByTutorIds(
            Set<String> tutorIds,
            LocalDate startDate,
            LocalDate endDate
    ) {
        if (tutorIds == null || tutorIds.isEmpty() || startDate == null || endDate == null) {
            return Map.of();
        }
        return sessionRepositorySql.sumCompletedSessionPriceByTutorIds(tutorIds, startDate, endDate)
                .stream()
                .collect(Collectors.toMap(
                        TutorPayrollProjection::getTutorId,
                        projection -> defaultBigDecimal(projection.getTotalAmount()),
                        (existing, replacement) -> existing
                ));
    }

    private BigDecimal defaultBigDecimal(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
