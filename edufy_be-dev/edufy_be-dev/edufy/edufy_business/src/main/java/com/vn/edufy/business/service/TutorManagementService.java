package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.tutor.admin.AdminTutorDetailView;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSearchRequest;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSummaryView;
import com.vn.edufy.business.dto.tutor.admin.TutorProfileUpdateRequest;
import com.vn.edufy.business.dto.tutor.admin.TutorStatusUpdateRequest;
import org.springframework.data.domain.Page;

public interface TutorManagementService {
    Page<AdminTutorSummaryView> search(AdminTutorSearchRequest request);

    AdminTutorDetailView getDetail(String tutorId);

    AdminTutorDetailView updateStatus(String tutorId, TutorStatusUpdateRequest request);

    AdminTutorDetailView updateProfile(String tutorId, TutorProfileUpdateRequest request);

    byte[] exportAllTutors(AdminTutorSearchRequest request);
}
