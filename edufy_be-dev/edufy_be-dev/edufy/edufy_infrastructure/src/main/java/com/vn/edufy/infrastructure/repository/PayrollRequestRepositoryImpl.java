package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.PayrollRequest;
import com.vn.edufy.business.dto.payroll.PayrollRequestFilterDTO;
import com.vn.edufy.business.repository.PayrollRequestRepository;
import com.vn.edufy.infrastructure.entity.PayrollRequestSql;
import com.vn.edufy.infrastructure.jpa.PayrollRequestRepositorySql;
import com.vn.edufy.infrastructure.mapper.PayrollRequestSqlMapper;
import com.vn.edufy.infrastructure.specification.PayrollRequestSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

@Repository
@Slf4j
@RequiredArgsConstructor
public class PayrollRequestRepositoryImpl implements PayrollRequestRepository {

    private final PayrollRequestRepositorySql payrollRequestRepositorySql;
    private final PayrollRequestSqlMapper payrollRequestSqlMapper;

    @Override
    public PayrollRequest findFirstByTutorIdAndMonthAndYearAndStatus(String tutorId, int month, int year) {
        return payrollRequestSqlMapper.from(payrollRequestRepositorySql
                .findFirstByTutorIdAndMonthAndYearAndIsDeletedFalseOrderByCreatedDateDesc(tutorId, month
                , year));
    }

    @Override
    public PayrollRequest save(PayrollRequest payrollRequest) {
        return payrollRequestSqlMapper.from(payrollRequestRepositorySql.save(payrollRequestSqlMapper.to(payrollRequest)));
    }

    @Override
    public PayrollRequest findById(String id) {
        return payrollRequestSqlMapper.from(payrollRequestRepositorySql.findPayrollRequestById(id));
    }

    @Override
    public Page<PayrollRequest> findPayrollRequests(Pageable pageable, PayrollRequestFilterDTO filter) {
        Specification<PayrollRequestSql> spec = PayrollRequestSpecification.buildPayrollSpecification(filter);
        return payrollRequestRepositorySql.findAll(spec, pageable)
                .map(payrollRequestSqlMapper::from);
    }

    @Override
    public Page<PayrollRequest> findPayrollRequestsInTrash(Pageable pageable, PayrollRequestFilterDTO filter) {
        Specification<PayrollRequestSql> spec = PayrollRequestSpecification.buildDeletedSpecification(filter);
        return payrollRequestRepositorySql.findAll(spec, pageable)
                .map(payrollRequestSqlMapper::from);
    }

    @Override
    public Page<PayrollRequest> findPayrollRequestsByTutor(Pageable pageable, PayrollRequestFilterDTO filter, String tutorId) {
        Specification<PayrollRequestSql> spec = PayrollRequestSpecification.buildPayrollSpecificationForTutor(filter, tutorId);
        return payrollRequestRepositorySql.findAll(spec, pageable)
                .map(payrollRequestSqlMapper::from);
    }

    @Override
    public int softDeleteById(String id) {
        return payrollRequestRepositorySql.softDeleteById(id);
    }

    @Override
    public int restoreById(String id) {
        return payrollRequestRepositorySql.restoreById(id);
    }

    @Override
    public int hardDeleteById(String id) {
        return payrollRequestRepositorySql.hardDeleteById(id);
    }
}
