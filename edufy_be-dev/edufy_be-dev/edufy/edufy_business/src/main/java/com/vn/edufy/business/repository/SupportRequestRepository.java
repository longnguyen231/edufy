package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.SupportRequest;
import com.vn.edufy.business.dto.support.SupportRequestSearchCriteria;
import com.vn.edufy.common.enums.support.SupportStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.Optional;

public interface SupportRequestRepository {
    void save(SupportRequest supportRequest);

    Page<SupportRequest> search(SupportRequestSearchCriteria criteria, Pageable pageable);

    Optional<SupportRequest> findById(String id);

    boolean existsByEmailInDay(String email, Instant startOfDay, Instant endOfDay, SupportStatus status, String phone);
}
