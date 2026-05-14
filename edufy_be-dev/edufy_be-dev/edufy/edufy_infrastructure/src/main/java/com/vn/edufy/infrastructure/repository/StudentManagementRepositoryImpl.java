package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.dto.student.admin.AdminStudentSearchCriteriaDTO;
import com.vn.edufy.business.repository.StudentManagementRepository;
import com.vn.edufy.infrastructure.entity.StudentSql;
import com.vn.edufy.infrastructure.jpa.StudentRepositorySql;
import com.vn.edufy.infrastructure.mapper.StudentSqlMapper;
import com.vn.edufy.infrastructure.specification.StudentAdminSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class StudentManagementRepositoryImpl implements StudentManagementRepository {

    private final StudentRepositorySql studentRepositorySql;
    private final StudentSqlMapper studentSqlMapper;

    @Override
    public Page<Student> search(AdminStudentSearchCriteriaDTO criteria, Pageable pageable) {
        Specification<StudentSql> spec = StudentAdminSpecification.buildSpecification(criteria);
        return studentRepositorySql.findAll(spec, pageable)
                .map(studentSqlMapper::from);
    }
}
