package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.RecommendClick;
import com.vn.edufy.business.repository.RecommendClickRepository;
import com.vn.edufy.infrastructure.jpa.RecommendClickRepositorySql;
import com.vn.edufy.infrastructure.mapper.RecommendClickSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class RecommendClickRepositoryImpl implements RecommendClickRepository {
    private final RecommendClickRepositorySql recommendClickRepositorySql;
    private final RecommendClickSqlMapper recommendClickSqlMapper;

    @Override
    public void save(RecommendClick recommendClick) {
        var entity = recommendClickSqlMapper.to(recommendClick);
        recommendClickRepositorySql.save(entity);
    }
}
