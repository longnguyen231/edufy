package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import com.vn.edufy.infrastructure.entity.TutorSubscriptionSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import static jakarta.persistence.LockModeType.PESSIMISTIC_WRITE;

public interface TutorSubscriptionRepositorySql extends JpaRepository<TutorSubscriptionSql, String> {
    boolean existsByTutorIdAndIsCurrentTrueAndIdNot(String tutorId, String excludeId);
    boolean existsByPlanIdAndIsCurrentTrue(String planId);

    @Query("""
        select ts
            from TutorSubscriptionSql ts
                where ts.tutorId = :tutorId
                  and ts.isCurrent = true
                  and (ts.isDeleted = false or ts.isDeleted is null)
    """)
    Optional<TutorSubscriptionSql> findByTutorIdAndIsCurrentTrue(String tutorId);

    @Query("""
        select ts
            from TutorSubscriptionSql ts
                where ts.tutorId = :tutorId
                  and ts.status = 'PENDING_PAYMENT'
                  and (ts.isCurrent = false or ts.isCurrent is null)
    """)
    Optional<TutorSubscriptionSql> findPendingTutorSubscriptionSqlByTutorId(String tutorId);

    @Lock(PESSIMISTIC_WRITE)
    @Query("""
        select ts
            from TutorSubscriptionSql ts
                where ts.id = :tutorSubscriptionId
    """)
    Optional<TutorSubscriptionSql> findTutorSubscriptionSqlForUpdateById(String tutorSubscriptionId);

    List<TutorSubscriptionSql> findByStatusAndIsDeletedFalse(TutorSubscriptionStatus status);

    @Query("""
        select ts
            from TutorSubscriptionSql ts
            where ts.tutorId in :tutorIds
              and ts.isCurrent = true
              and (ts.isDeleted = false or ts.isDeleted is null)
    """)
    List<TutorSubscriptionSql> findByTutorIdInAndIsCurrentTrue(Collection<String> tutorIds);

    @Query("""
        select ts.planId as planId,
               count(ts) as totalRegistrations,
               sum(case when ts.status = 'ACTIVE' then 1 else 0 end) as activeCount,
               sum(case when ts.status = 'PENDING_PAYMENT' then 1 else 0 end) as pendingPaymentCount,
               sum(case when ts.status = 'REFUNDED' then 1 else 0 end) as refundedCount,
               sum(case when ts.isCurrent = true then 1 else 0 end) as currentCount
        from TutorSubscriptionSql ts
        where (ts.isDeleted = false or ts.isDeleted is null)
          and ts.planId = :planId
        group by ts.planId
    """)
    List<Object[]> aggregateByPlanId(@Param("planId") String planId);

    @Query("""
        select ts.planId as planId,
               count(ts) as totalRegistrations,
               sum(case when ts.status = 'ACTIVE' then 1 else 0 end) as activeCount,
               sum(case when ts.status = 'PENDING_PAYMENT' then 1 else 0 end) as pendingPaymentCount,
               sum(case when ts.status = 'REFUNDED' then 1 else 0 end) as refundedCount,
               sum(case when ts.isCurrent = true then 1 else 0 end) as currentCount
        from TutorSubscriptionSql ts
        where (ts.isDeleted = false or ts.isDeleted is null)
        group by ts.planId
    """)
    List<Object[]> aggregateAll();

    @Query("""
        select ts
          from TutorSubscriptionSql ts
         where (ts.isDeleted = false or ts.isDeleted is null)
           and ts.isCurrent = true
           and ts.status = 'ACTIVE'
           and ts.endAt is not null
           and ts.endAt <= :now
    """)
    List<TutorSubscriptionSql> findExpiredActive(@Param("now") Instant now);

    @Query("""
        select ts
          from TutorSubscriptionSql ts
         where (ts.isDeleted = false or ts.isDeleted is null)
           and ts.isCurrent = true
           and ts.status = 'ACTIVE'
           and ts.endAt is not null
           and ts.endAt between :from and :to
    """)
    List<TutorSubscriptionSql> findActiveEndingBetween(@Param("from") Instant from, @Param("to") Instant to);
}
