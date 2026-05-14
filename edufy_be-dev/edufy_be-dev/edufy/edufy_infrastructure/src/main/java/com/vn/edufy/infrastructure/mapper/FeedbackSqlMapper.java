package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Feedback;
import com.vn.edufy.infrastructure.entity.FeedbackSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface FeedbackSqlMapper {
    FeedbackSql to(Feedback feedback);
    Feedback from(FeedbackSql feedbackSql);
}
