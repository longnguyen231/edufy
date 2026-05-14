package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.dto.response.feedback.AdminFeedbackPageResponseDTO;
import com.vn.edufy.application.dto.response.feedback.FeedbackSummaryResponseDTO;
import com.vn.edufy.application.dto.response.feedback.TutorFeedbackMetricResponseDTO;
import com.vn.edufy.business.dto.feedback.AdminFeedbackAggregateDTO;
import com.vn.edufy.business.dto.feedback.FeedbackDTO;
import com.vn.edufy.business.dto.feedback.TutorFeedbackMetricViewDTO;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class AdminFeedbackApiMapper {

    public AdminFeedbackPageResponseDTO toResponse(AdminFeedbackAggregateDTO aggregate) {
        PageResponse<FeedbackDTO> pageResponse = PageResponse.from(aggregate.getFeedbackPage());
        FeedbackSummaryResponseDTO summaryResponse = new FeedbackSummaryResponseDTO(
                aggregate.getSummary().getTotal(),
                aggregate.getSummary().getGoodCount(),
                aggregate.getSummary().getBadCount(),
                aggregate.getSummary().getAverage()
        );
        List<TutorFeedbackMetricResponseDTO> positive = aggregate.getTopPositive().stream()
                .map(this::toMetricResponse)
                .toList();
        List<TutorFeedbackMetricResponseDTO> negative = aggregate.getTopNegative().stream()
                .map(this::toMetricResponse)
                .toList();
        return new AdminFeedbackPageResponseDTO(
                pageResponse,
                summaryResponse,
                positive,
                negative
        );
    }

    private TutorFeedbackMetricResponseDTO toMetricResponse(TutorFeedbackMetricViewDTO view) {
        return new TutorFeedbackMetricResponseDTO(
                view.getTutorId(),
                view.getTutorName(),
                view.getTotal(),
                view.getAverage(),
                view.getGoodCount(),
                view.getBadCount()
        );
    }
}
