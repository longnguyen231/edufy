package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Refund;
import com.vn.edufy.business.dto.refund.RefundFilterDTO;
import com.vn.edufy.business.repository.RefundRepository;
import com.vn.edufy.common.enums.refund.Status;
import com.vn.edufy.infrastructure.entity.RefundSql;
import com.vn.edufy.infrastructure.jpa.RefundRepositorySql;
import com.vn.edufy.infrastructure.mapper.RefundSqlMapper;
import com.vn.edufy.infrastructure.specification.RefundSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
@Slf4j
@RequiredArgsConstructor
public class RefundRepositoryImpl implements RefundRepository {

    private final RefundRepositorySql refundRequestRepositorySql;
    private final RefundSqlMapper refundSqlMapper;

    @Override
    public Refund save(Refund refund) {
        var refundSql = refundRequestRepositorySql.save(refundSqlMapper.to(refund));
        return refundSqlMapper.from(refundSql);
    }

    @Override
    public Optional<Refund> findRefundById(String id) {
        return refundRequestRepositorySql.findRefundById(id)
                .map(refundSqlMapper::from);
    }

    @Override
    public boolean existsOrderItemIdAndStatusIn(String sessionId, String studentId, List<Status> statuses) {
        return refundRequestRepositorySql.existsSessionIdAndStudentIdAndStatusIn(sessionId, studentId, statuses);
    }

    @Override
    public Page<Refund> findRefunds(Pageable pageable, RefundFilterDTO filter) {
        Specification<RefundSql> spec = RefundSpecification.buildSpecification(filter);
        return refundRequestRepositorySql.findAll(spec, pageable)
                .map(refundSqlMapper::from);
    }

    @Override
    public Page<Refund> findRefundsInTrash(Pageable pageable, RefundFilterDTO filter) {
        Specification<RefundSql> spec = RefundSpecification.buildDeletedSpecification(filter);
        return refundRequestRepositorySql.findAll(spec, pageable)
                .map(refundSqlMapper::from);
    }
    @Override
    public Page<Refund> findRefundsByStudent(Pageable pageable, RefundFilterDTO filter, String studentId) {
        Specification<RefundSql> spec = RefundSpecification.buildSpecificationForStudent(filter, studentId);
        return refundRequestRepositorySql.findAll(spec, pageable)
                .map(refundSqlMapper::from);
    }

    @Override
    public int softDeleteById(String id) {
        return refundRequestRepositorySql.softDeleteById(id);
    }

    @Override
    public int restoreById(String id) {
        return refundRequestRepositorySql.restoreById(id);
    }

    @Override
    public int hardDelete(String id) {
        return refundRequestRepositorySql.hardDelete(id);
    }
}
