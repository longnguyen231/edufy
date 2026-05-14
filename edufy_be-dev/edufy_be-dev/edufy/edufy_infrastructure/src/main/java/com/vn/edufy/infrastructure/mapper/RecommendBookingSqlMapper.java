package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.RecommendBooking;
import com.vn.edufy.infrastructure.entity.RecommendBookingSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface RecommendBookingSqlMapper {
    RecommendBookingSql to(RecommendBooking domain);
    RecommendBooking from(RecommendBookingSql entity);
}
