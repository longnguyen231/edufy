package com.vn.edufy.business.repository.admin;

import com.vn.edufy.business.dto.admin.criteria.AdminSessionSearchCriteriaDTO;
import com.vn.edufy.business.repository.admin.model.AdminSessionDetailReadModel;
import com.vn.edufy.business.repository.admin.model.AdminSessionReadModel;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

public interface AdminSessionReadRepository {
    Page<AdminSessionReadModel> searchSessions(AdminSessionSearchCriteriaDTO criteria, Pageable pageable);

    Optional<AdminSessionDetailReadModel> getSessionDetail(String sessionId);
}
