package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.student.admin.AdminStudentDetailViewDTO;
import com.vn.edufy.business.dto.student.admin.AdminStudentSearchRequestDTO;
import com.vn.edufy.business.dto.student.admin.AdminStudentSummaryView;
import com.vn.edufy.business.dto.student.admin.StudentFlagUpdateRequestDTO;
import com.vn.edufy.business.dto.student.admin.StudentProfileUpdateRequestDTO;
import com.vn.edufy.business.dto.student.admin.StudentResendVerificationRequestDTO;
import com.vn.edufy.business.dto.student.admin.StudentStatusUpdateRequestDTO;
import org.springframework.data.domain.Page;

public interface StudentManagementService {
    Page<AdminStudentSummaryView> search(AdminStudentSearchRequestDTO request);

    AdminStudentDetailViewDTO getDetail(String studentId);

    AdminStudentDetailViewDTO updateStatus(String studentId, StudentStatusUpdateRequestDTO request);

    AdminStudentDetailViewDTO updateProfile(String studentId, StudentProfileUpdateRequestDTO request);

    AdminStudentDetailViewDTO updateVipFlag(String studentId, StudentFlagUpdateRequestDTO request);

    AdminStudentDetailViewDTO updateHighRiskFlag(String studentId, StudentFlagUpdateRequestDTO request);

    AdminStudentDetailViewDTO lockAccount(String studentId, StudentFlagUpdateRequestDTO request);

    AdminStudentDetailViewDTO unlockAccount(String studentId, StudentFlagUpdateRequestDTO request);

    AdminStudentDetailViewDTO resendVerification(String studentId, StudentResendVerificationRequestDTO request);

    byte[] exportAllStudents(AdminStudentSearchRequestDTO request);
}
