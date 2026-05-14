package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.tutor.TutorFilterDTO;
import com.vn.edufy.business.dto.tutor.TutorStudentCountDTO;
import com.vn.edufy.business.repository.TutorRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.infrastructure.entity.TutorSql;
import com.vn.edufy.infrastructure.jpa.TutorRepositorySql;
import com.vn.edufy.infrastructure.mapper.TutorSqlMapper;
import com.vn.edufy.infrastructure.projection.TutorStudentCountProjection;
import com.vn.edufy.infrastructure.specification.TutorSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
@RequiredArgsConstructor
public class TutorRepositoryImpl implements UserRepository<Tutor>, TutorRepository {
    private final TutorSqlMapper tutorSqlMapper;
    private final TutorRepositorySql tutorRepositorySql;

    @Override
    public Tutor save(Tutor student) {
        var tutorSql = tutorRepositorySql.save(tutorSqlMapper.to(student));
        return tutorSqlMapper.from(tutorSql);
    }

    @Override
    public Tutor getUserByUsername(String username) {
        return tutorSqlMapper.from(tutorRepositorySql.findTutorByUserName(username));
    }

    @Override
    public Optional<Tutor> getUserById(String id) {
        return tutorRepositorySql.findTutorById(id).map(tutorSqlMapper::from);
    }

    @Override
    public Tutor getUserByAccountId(String accountId) {
        return tutorSqlMapper.from(tutorRepositorySql.findTutorByAccountId(accountId));
    }

    @Override
    public List<Tutor> getUsersByIds(Collection<String> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return tutorRepositorySql.findTutorsByIds(ids).stream()
                .map(this::mapWithDerivedFields)
                .toList();
    }

    @Override
    public Optional<Tutor> getUserByPhone(String phone) {
        return tutorRepositorySql.findTutorByPhone(phone).map(tutorSqlMapper::from);
    }

    @Override
    public Optional<Tutor> getVerifiedUserById(String id) {
        return tutorRepositorySql.findVerifiedTutorById(id).map(tutorSqlMapper::from);
    }

    @Override
    public List<String> getTutorIds(TutorFilterDTO filter) {
        Specification<TutorSql> spec = TutorSpecification.buildSpecification(filter);
        return tutorRepositorySql.findAll(spec).stream()
                .map(TutorSql::getId)
                .toList();
    }

    @Override
    public Page<Tutor> getTutorsByStudentId(Pageable pageable, TutorFilterDTO filter, String studentId) {
        Specification<TutorSql> spec = TutorSpecification.buildSpecification(filter, studentId);
        Pageable pageableOverrideSort = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize()
        );
        Page<TutorSql> tutors = tutorRepositorySql.findAll(spec, pageableOverrideSort);
        return tutors.map(tutorSqlMapper::from);
    }

    private Tutor mapWithDerivedFields(TutorSql tutorSql) {
        Tutor tutor = tutorSqlMapper.from(tutorSql);
        if (tutor != null && tutorSql != null) {
            tutor.setSubscriptionBoostWeight(defaultInt(tutorSql.getSubscriptionBoostWeight()));
            tutor.setAverageRating(defaultDouble(tutorSql.getAverageRating()));
            tutor.setReviewCount(defaultLong(tutorSql.getReviewCount()));
        }
        return tutor;
    }

    private Integer defaultInt(Integer value) {
        return value == null ? 0 : value;
    }

    private Double defaultDouble(Double value) {
        return value == null ? 0.0 : value;
    }

    private Long defaultLong(Long value) {
        return value == null ? 0L : value;
    }

    @Override
    public List<Tutor> getTutorByIds(Set<String> ids) {
        return tutorRepositorySql.findTutorByIds(ids)
                .stream().map(tutorSqlMapper::from).toList();
    }

    @Override
    public List<Tutor> getTutorByIdsIncludingDeleted(Set<String> ids) {
        return tutorRepositorySql.findTutorByIdsIncludingDeleted(ids)
                .stream().map(tutorSqlMapper::from).toList();
    }

    @Override
    public List<TutorStudentCountDTO> getTopTutorsByStudentCount(int limit) {
        List<TutorStudentCountProjection> projections = tutorRepositorySql.findTopTutorsByStudentCounts(limit);
        return projections.stream()
                .map(p -> new TutorStudentCountDTO(p.getTutorId(),
                        p.getStudentCount() == null ? 0L : p.getStudentCount()))
                .toList();
    }

    @Override
    public Page<Tutor> findTutorsWithCompletedSessionsInMonth(
            LocalDate startOfMonth,
            LocalDate endOfMonth,
            Pageable pageable
    ) {
        return tutorRepositorySql.findTutorsWithCompletedSessionsInMonth(startOfMonth, endOfMonth, pageable)
                .map(tutorSqlMapper::from);
    }

    @Override
    public Page<Tutor> findAllTutorsByStatus(Status status, Pageable pageable) {
        return tutorRepositorySql.findAllTutorsByStatus(status, pageable).map(tutorSqlMapper::from);
    }

    @Override
    public Page<Tutor> findTutorsReadyForPayroll(
            LocalDate startOfMonth,
            LocalDate endOfMonth,
            Pageable pageable,
            String keyword
    ) {
        Specification<TutorSql> spec = TutorSpecification.isNotDeleted()
                .and(TutorSpecification.hasCompletedSessionsBetween(startOfMonth, endOfMonth));
        if (keyword != null && !keyword.isBlank()) {
            spec = spec.and(TutorSpecification.filterByNameContaining(keyword));
        }
        return tutorRepositorySql.findAll(spec, pageable).map(tutorSqlMapper::from);
    }
}
