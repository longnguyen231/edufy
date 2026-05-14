package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSearchCriteria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface TutorManagementRepository {
    Page<Tutor> search(AdminTutorSearchCriteria criteria, Pageable pageable);
}
