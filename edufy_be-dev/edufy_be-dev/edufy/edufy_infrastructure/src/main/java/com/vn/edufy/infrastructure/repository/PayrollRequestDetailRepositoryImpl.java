package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.PayrollRequestDetail;
import com.vn.edufy.business.repository.PayrollRequestDetailRepository;
import com.vn.edufy.infrastructure.entity.PayrollRequestDetailSql;
import com.vn.edufy.infrastructure.jpa.PayrollRequestDetailRepositorySql;
import com.vn.edufy.infrastructure.mapper.PayrollRequestDetailSqlMapper;
import com.vn.edufy.infrastructure.specification.PayrollRequestDetailSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.stream.Collectors;

@Repository
@Slf4j
@RequiredArgsConstructor
public class PayrollRequestDetailRepositoryImpl implements PayrollRequestDetailRepository {

    private final PayrollRequestDetailSqlMapper payrollRequestDetailSqlMapper;
    private final PayrollRequestDetailRepositorySql payrollRequestDetailRepositorySql;

    @Override
    public void saveAll(List<PayrollRequestDetail> details) {
        List<PayrollRequestDetailSql> entities = details.stream()
                .map(payrollRequestDetailSqlMapper::to)
                .collect(Collectors.toList());
        payrollRequestDetailRepositorySql.saveAll(entities);
    }

    @Override
    public List<PayrollRequestDetail> findByPayrollRequestId(String payrollRequestId) {
        Specification<PayrollRequestDetailSql> spec = PayrollRequestDetailSpecification.buildSpecification(payrollRequestId);
        return payrollRequestDetailRepositorySql.findAll(spec)
                .stream()
                .map(payrollRequestDetailSqlMapper::from)
                .toList();
    }
}
