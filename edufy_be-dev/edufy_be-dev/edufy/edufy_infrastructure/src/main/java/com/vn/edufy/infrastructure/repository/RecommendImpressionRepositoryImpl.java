package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.RecommendImpression;
import com.vn.edufy.business.repository.RecommendImpressionRepository;
import com.vn.edufy.infrastructure.jpa.RecommendImpressionRepositorySql;
import com.vn.edufy.infrastructure.mapper.RecommendImpressionSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RecommendImpressionRepositoryImpl implements RecommendImpressionRepository {
    private final RecommendImpressionRepositorySql recommendImpressionRepositorySql;
    private final RecommendImpressionSqlMapper recommendImpressionMapper;
    @Override
    public void save(RecommendImpression recommendImpression) {
        var recommendImpressionSql = recommendImpressionMapper.to(recommendImpression);
        recommendImpressionRepositorySql.save(recommendImpressionSql);
    }
}
