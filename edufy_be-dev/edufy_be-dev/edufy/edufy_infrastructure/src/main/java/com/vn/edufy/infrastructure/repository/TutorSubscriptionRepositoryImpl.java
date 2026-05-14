package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.dto.subscription.SubscriptionPlanMetricsDTO;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import com.vn.edufy.infrastructure.jpa.TutorSubscriptionRepositorySql;
import com.vn.edufy.infrastructure.mapper.TutorSubscriptionSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigInteger;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class TutorSubscriptionRepositoryImpl implements TutorSubscriptionRepository {
    private final TutorSubscriptionSqlMapper tutorSubscriptionSqlMapper;
    private final TutorSubscriptionRepositorySql tutorSubscriptionRepositorySql;

    @Override
    public TutorSubscription save(TutorSubscription tutorSubscription) {
        var tsSql = tutorSubscriptionSqlMapper.to(tutorSubscription);
        var savedTsSql = tutorSubscriptionRepositorySql.save(tsSql);
        return tutorSubscriptionSqlMapper.from(savedTsSql);
    }

    @Override
    public boolean existsOtherCurrentSubscription(String tutorId, String excludeSubscriptionId) {
        return tutorSubscriptionRepositorySql.existsByTutorIdAndIsCurrentTrueAndIdNot(tutorId, excludeSubscriptionId);
    }

    @Override
    public Optional<TutorSubscription> findCurrentByTutorId(String tutorId) {
        return tutorSubscriptionRepositorySql.findByTutorIdAndIsCurrentTrue(tutorId)
                .map(tutorSubscriptionSqlMapper::from);
    }

    @Override
    public Optional<TutorSubscription> findPendingPaymentByTutorId(String tutorId) {
        return tutorSubscriptionRepositorySql.findPendingTutorSubscriptionSqlByTutorId(tutorId)
                .map(tutorSubscriptionSqlMapper::from);
    }

    @Override
    public Optional<TutorSubscription> getTutorSubscriptionForUpdateById(String tutorSubscriptionId) {
        return tutorSubscriptionRepositorySql.findTutorSubscriptionSqlForUpdateById(tutorSubscriptionId)
                .map(tutorSubscriptionSqlMapper::from);
    }

    @Override
    public List<TutorSubscription> findByStatus(TutorSubscriptionStatus status) {
        return tutorSubscriptionRepositorySql.findByStatusAndIsDeletedFalse(status)
                .stream()
                .map(tutorSubscriptionSqlMapper::from)
                .toList();
    }

    @Override
    public List<TutorSubscription> findCurrentByTutorIds(Set<String> tutorIds) {
        if (tutorIds == null || tutorIds.isEmpty()) {
            return List.of();
        }
        return tutorSubscriptionRepositorySql.findByTutorIdInAndIsCurrentTrue(tutorIds)
                .stream()
                .map(tutorSubscriptionSqlMapper::from)
                .toList();
    }

    @Override
    public boolean existsCurrentByPlanId(String planId) {
        return tutorSubscriptionRepositorySql.existsByPlanIdAndIsCurrentTrue(planId);
    }

    @Override
    public SubscriptionPlanMetricsDTO getPlanMetrics(String planId) {
        List<Object[]> rows = tutorSubscriptionRepositorySql.aggregateByPlanId(planId);
        if (rows == null || rows.isEmpty()) {
            return SubscriptionPlanMetricsDTO.empty(planId);
        }
        return toMetrics(rows.get(0));
    }

    @Override
    public List<SubscriptionPlanMetricsDTO> getAllPlanMetrics() {
        return tutorSubscriptionRepositorySql.aggregateAll().stream()
                .map(this::toMetrics)
                .toList();
    }

    @Override
    public List<TutorSubscription> findExpiredActiveSubscriptions(Instant now) {
        return tutorSubscriptionRepositorySql.findExpiredActive(now)
                .stream()
                .map(tutorSubscriptionSqlMapper::from)
                .toList();
    }

    private SubscriptionPlanMetricsDTO toMetrics(Object[] row) {
        return SubscriptionPlanMetricsDTO.builder()
                .planId((String) row[0])
                .totalRegistrations(asLong(row[1]))
                .activeCount(asLong(row[2]))
                .pendingPaymentCount(asLong(row[3]))
                .refundedCount(asLong(row[4]))
                .currentUsageCount(asLong(row[5]))
                .build();
    }

    private long asLong(Object value) {
        if (value == null) {
            return 0;
        }
        if (value instanceof Long l) {
            return l;
        }
        if (value instanceof Integer i) {
            return i.longValue();
        }
        if (value instanceof BigInteger bi) {
            return bi.longValue();
        }
        return Long.parseLong(value.toString());
    }
}
