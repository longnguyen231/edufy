package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.admin.feedback.AdminFeedbackSearchRequestDTO;
import com.vn.edufy.business.dto.feedback.FeedbackSearchCriteriaDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.time.Instant;
import java.time.OffsetDateTime;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface AdminFeedbackReqResMapper {

    @Mapping(target = "createdFrom", source = "createdFrom")
    @Mapping(target = "createdTo", source = "createdTo")
    FeedbackSearchCriteriaDTO toCriteria(AdminFeedbackSearchRequestDTO request);

    default Instant map(OffsetDateTime value) {
        return value == null ? null : value.toInstant();
    }
}
