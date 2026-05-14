package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Session;
import com.vn.edufy.business.dto.session.SessionFilterDTO;
import com.vn.edufy.business.dto.session.SessionTutorFilterDTO;
import com.vn.edufy.common.enums.session.Status;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface SessionRepository {
    List<Session> findByTutorId(String tutorId);
    List<Session> findSessionByIds(Set<String> sessionIds);
    List<Session> findByStudentAndDates(String studentId,  Set<LocalDate> dates);
    void saveAll(List<Session> sessions);
    Page<Session> findSessionStudentById(Pageable pageable, SessionFilterDTO filter, String studentId);
    Page<Session> findSessionTutorById(Pageable pageable, SessionFilterDTO filter, String tutorId);
    Page<Session> findWeeklySessionsByTutorId(Pageable pageable, SessionTutorFilterDTO filter, String tutorId, Instant startInstant, Instant endInstant);
    void save(Session session);
    Session findSessionById(String id);
    Page<Session> findByStatusAndIsDeletedFalse(Status status, Pageable pageable);
    Optional<Session> findSessionByIDAndCreatedBy(String id, String createdBy);
    long countByTutorAndDateRangeExcludingStatuses(String tutorId, LocalDate startDate, LocalDate endDate, Set<Status> excludedStatuses);
    long countCompletedSessions(String tutorId, LocalDate startDate, LocalDate endDate);
    boolean existsOverlappingSession(LocalDate date, String tutorId, LocalTime startHour, LocalTime endHour);
    List<Session> findSessionsWithRejectedOrNoRefundByStudentId(String studentId);
    long countAll();
    long countByStatuses(Set<Status> statuses);
    long countByConfirm(boolean confirmed);
    java.math.BigDecimal sumPriceByStatusesAndDateRange(Set<Status> statuses, java.time.LocalDate from, java.time.LocalDate to);
    List<Session> findSessionByStatus(List<Status> statuses, LocalDate currentDate, LocalTime currentTime);
    List<Session> findSessionsByMonthAndStatus(String tutorId, int month, int year, Status status);
    Page<Session> findPayrollSessions(Pageable pageable, SessionFilterDTO filter, Set<String> sessionIds);
    List<Session> findByTutorAndMonth(String tutorId, int month, int year);
    java.util.Map<String, java.math.BigDecimal> sumCompletedSessionPriceByTutorIds(
            Set<String> tutorIds,
            LocalDate startDate,
            LocalDate endDate
    );
}
