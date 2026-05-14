package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.SupportRequest;
import com.vn.edufy.business.dto.support.SupportRequestSearchCriteria;
import com.vn.edufy.business.repository.SupportRequestRepository;
import com.vn.edufy.common.enums.support.SupportStatus;
import com.vn.edufy.infrastructure.entity.SupportRequestSql;
import com.vn.edufy.infrastructure.jpa.SupportRequestRepositorySql;
import com.vn.edufy.infrastructure.mapper.SupportRequestSqlMapper;
import com.vn.edufy.infrastructure.specification.SupportRequestSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;

@Repository
@Slf4j
@RequiredArgsConstructor
public class SupportRequestRepositoryImpl implements SupportRequestRepository {

    private final SupportRequestRepositorySql supportRequestRepositorySql;
    private final SupportRequestSqlMapper supportRequestSqlMapper;

    @Override
    public void save(SupportRequest supportRequest) {
        supportRequestRepositorySql.save(supportRequestSqlMapper.to(supportRequest));
    }

    @Override
    public Page<SupportRequest> search(SupportRequestSearchCriteria criteria, Pageable pageable) {
        Specification<SupportRequestSql> spec = SupportRequestSpecification.buildSpecification(criteria);
        return supportRequestRepositorySql.findAll(spec, pageable)
                .map(supportRequestSqlMapper::from);
    }

    @Override
    public Optional<SupportRequest> findById(String id) {
        return supportRequestRepositorySql.findSupportById(id)
                .map(supportRequestSqlMapper::from);
    }

    @Override
    public boolean existsByEmailInDay(String email, Instant startOfDay, Instant endOfDay, SupportStatus status, String phone) {
        return supportRequestRepositorySql.existsByEmailInDay(email, startOfDay, endOfDay, status, phone);
    }
}
