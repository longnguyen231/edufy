package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.RecommendBooking;
import com.vn.edufy.business.repository.RecommendBookingRepository;
import com.vn.edufy.infrastructure.jpa.RecommendBookingRepositorySql;
import com.vn.edufy.infrastructure.mapper.RecommendBookingSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class RecommendBookingRepositoryImpl implements RecommendBookingRepository {
    private final RecommendBookingRepositorySql recommendBookingRepositorySql;
    private final RecommendBookingSqlMapper recommendBookingSqlMapper;

    @Override
    public void save(RecommendBooking recommendBooking) {
        var entity = recommendBookingSqlMapper.to(recommendBooking);
        recommendBookingRepositorySql.save(entity);
    }
}
