package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Feedback;
import com.vn.edufy.business.dto.feedback.FeedbackSearchCriteriaDTO;
import com.vn.edufy.business.dto.feedback.FeedbackSummaryMetricsDTO;
import com.vn.edufy.business.dto.feedback.TutorFeedbackMetricDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.Optional;

public interface FeedbackRepository {
    Feedback save(Feedback feedback);
    Page<Feedback> getFeedbackByTutorId(Pageable pageable, String tutorId);
    Page<Feedback> search(Pageable pageable, FeedbackSearchCriteriaDTO criteria);
    FeedbackSummaryMetricsDTO summarize(FeedbackSearchCriteriaDTO criteria);
    java.util.List<TutorFeedbackMetricDTO> aggregateByTutor(FeedbackSearchCriteriaDTO criteria);
    Optional<Feedback> getFeedbackById(String id);
    Optional<Feedback> getFeedbackBySessionId(String sessionId);
    boolean existsBySessionId(String sessionId);
    void deleteFeedback(String feedbackId);
}
