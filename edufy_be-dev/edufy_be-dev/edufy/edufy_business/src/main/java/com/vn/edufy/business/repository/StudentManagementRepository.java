package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.dto.student.admin.AdminStudentSearchCriteriaDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface StudentManagementRepository {
    Page<Student> search(AdminStudentSearchCriteriaDTO criteria, Pageable pageable);
}
