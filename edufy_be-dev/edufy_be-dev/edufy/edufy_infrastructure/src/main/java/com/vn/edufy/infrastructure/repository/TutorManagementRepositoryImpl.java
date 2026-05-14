package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.tutor.admin.AdminTutorSearchCriteria;
import com.vn.edufy.business.repository.TutorManagementRepository;
import com.vn.edufy.infrastructure.entity.TutorSql;
import com.vn.edufy.infrastructure.jpa.TutorRepositorySql;
import com.vn.edufy.infrastructure.mapper.TutorSqlMapper;
import com.vn.edufy.infrastructure.specification.TutorAdminSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class TutorManagementRepositoryImpl implements TutorManagementRepository {

    private final TutorRepositorySql tutorRepositorySql;
    private final TutorSqlMapper tutorSqlMapper;

    @Override
    public Page<Tutor> search(AdminTutorSearchCriteria criteria, Pageable pageable) {
        Specification<TutorSql> spec = TutorAdminSpecification.buildSpecification(criteria);
        return tutorRepositorySql.findAll(spec, pageable)
                .map(tutorSqlMapper::from);
    }
}
