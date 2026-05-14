package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Feedback;
import com.vn.edufy.business.dto.feedback.*;
import com.vn.edufy.business.dto.feedback.FeedbackSearchCriteriaDTO;
import org.springframework.data.domain.Page;

public interface FeedbackService {
    Feedback createFeedbackForTutor(FeedbackCreateDTO feedbackDTO, String sessionId, String sessionHeaderId);
    Feedback modifyFeedbackForTutor(FeedbackModifyDTO feedbackDTO, String sessionHeaderId);
    Page<FeedbackDTO> getFeedbackByTutorId(FeedbackSearchDTO feedbackSearchDTO);
    Page<FeedbackDTO> search(org.springframework.data.domain.Pageable pageable, FeedbackSearchCriteriaDTO criteria);
    AdminFeedbackAggregateDTO searchAdmin(FeedbackSearchCriteriaDTO criteria, int page, int size, String sort);
    FeedbackAvgDTO getFeedbackAverage(String tutorId);
    FeedbackDTO getFeedbackBySessionId(String sessionId);
    FeedbackSummaryMetricsDTO getSummary(FeedbackSearchCriteriaDTO criteria);
    java.util.List<TutorFeedbackMetricDTO> getTutorMetrics(FeedbackSearchCriteriaDTO criteria);
    void deleteFeedback(String feedbackId);
}
