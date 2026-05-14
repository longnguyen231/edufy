package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.StudentInteraction;
import com.vn.edufy.business.repository.StudentInteractionRepository;
import com.vn.edufy.infrastructure.entity.StudentInteractionSql;
import com.vn.edufy.infrastructure.jpa.StudentInteractionRepositorySql;
import com.vn.edufy.infrastructure.mapper.StudentInteractionSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class StudentInteractionRepositoryImpl implements StudentInteractionRepository {

    private final StudentInteractionRepositorySql studentInteractionRepositorySql;
    private final StudentInteractionSqlMapper studentInteractionSqlMapper;

    @Override
    public StudentInteraction save(StudentInteraction interaction) {
        StudentInteractionSql entity = studentInteractionSqlMapper.to(interaction);
        StudentInteractionSql saved = studentInteractionRepositorySql.save(entity);
        return studentInteractionSqlMapper.from(saved);
    }
}
