package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Feedback;
import com.vn.edufy.business.dto.feedback.FeedbackSearchCriteriaDTO;
import com.vn.edufy.business.dto.feedback.FeedbackSummaryMetricsDTO;
import com.vn.edufy.business.dto.feedback.TutorFeedbackMetricDTO;
import com.vn.edufy.business.repository.FeedbackRepository;
import com.vn.edufy.infrastructure.entity.FeedbackSql;
import com.vn.edufy.infrastructure.jpa.FeedbackRepositorySql;
import com.vn.edufy.infrastructure.mapper.FeedbackSqlMapper;
import com.vn.edufy.infrastructure.specification.FeedbackSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.stream.Collectors;

@Repository
@Slf4j
@RequiredArgsConstructor
public class FeedbackRepositoryImpl implements FeedbackRepository {

    private final FeedbackRepositorySql feedbackRepositorySql;
    private final FeedbackSqlMapper feedbackSqlMapper;

    @Override
    public Feedback save(Feedback feedback) {
        var feedbackSql = feedbackSqlMapper.to(feedback);
        feedbackSql = feedbackRepositorySql.save(feedbackSql);
        return feedbackSqlMapper.from(feedbackSql);
    }

    public Page<Feedback> getFeedbackByTutorId(Pageable pageable, String tutorId) {
        Specification<FeedbackSql> spec = FeedbackSpecification.buildSpecification(tutorId);
        return feedbackRepositorySql.findAll(spec, pageable)
                .map(feedbackSqlMapper::from);
    }

    @Override
    public Page<Feedback> search(Pageable pageable, FeedbackSearchCriteriaDTO criteria) {
        Specification<FeedbackSql> spec = FeedbackSpecification.buildSpecification(criteria);
        return feedbackRepositorySql.findAll(spec, pageable).map(feedbackSqlMapper::from);
    }

    @Override
    public FeedbackSummaryMetricsDTO summarize(FeedbackSearchCriteriaDTO criteria) {
        Specification<FeedbackSql> spec = FeedbackSpecification.buildSpecification(criteria);
        var feedbacks = feedbackRepositorySql.findAll(spec).stream()
                .map(feedbackSqlMapper::from)
                .toList();
        long total = feedbacks.size();
        if (total == 0) {
            return FeedbackSummaryMetricsDTO.builder()
                    .total(0)
                    .goodCount(0)
                    .badCount(0)
                    .average(0.0)
                    .build();
        }
        long goodCount = feedbacks.stream().filter(f -> f.getStar() != null && f.getStar().doubleValue() >= 4.0).count();
        long badCount = feedbacks.stream().filter(f -> f.getStar() != null && f.getStar().doubleValue() <= 2.0).count();
        double average = feedbacks.stream()
                .filter(f -> f.getStar() != null)
                .mapToDouble(f -> f.getStar().doubleValue())
                .average()
                .orElse(0.0);
        return FeedbackSummaryMetricsDTO.builder()
                .total(total)
                .goodCount(goodCount)
                .badCount(badCount)
                .average(average)
                .build();
    }

    @Override
    public java.util.List<TutorFeedbackMetricDTO> aggregateByTutor(FeedbackSearchCriteriaDTO criteria) {
        Specification<FeedbackSql> spec = FeedbackSpecification.buildSpecification(criteria);
        var feedbacks = feedbackRepositorySql.findAll(spec).stream()
                .map(feedbackSqlMapper::from)
                .toList();
        return feedbacks.stream()
                .collect(Collectors.groupingBy(Feedback::getTutorId))
                .entrySet()
                .stream()
                .map(entry -> {
                    var list = entry.getValue();
                    long total = list.size();
                    double avg = list.stream()
                            .filter(f -> f.getStar() != null)
                            .mapToDouble(f -> f.getStar().doubleValue())
                            .average()
                            .orElse(0.0);
                    long good = list.stream().filter(f -> f.getStar() != null && f.getStar().doubleValue() >= 4.0).count();
                    long bad = list.stream().filter(f -> f.getStar() != null && f.getStar().doubleValue() <= 2.0).count();
                    return TutorFeedbackMetricDTO.builder()
                            .tutorId(entry.getKey())
                            .total(total)
                            .average(avg)
                            .goodCount(good)
                            .badCount(bad)
                            .build();
                })
                .toList();
    }

    @Override
    public Optional<Feedback> getFeedbackById(String id) {
        return feedbackRepositorySql.findById(id)
                .map(feedbackSqlMapper::from);
    }

    @Override
    public Optional<Feedback> getFeedbackBySessionId(String sessionId) {
        return feedbackRepositorySql.findBySessionIdAndIsDeletedFalse(sessionId)
                .map(feedbackSqlMapper::from);
    }

    @Override
    public boolean existsBySessionId(String sessionId) {
        return feedbackRepositorySql.existsBySessionIdAndIsDeletedFalse(sessionId);
    }

    @Override
    public void deleteFeedback(String feedbackId) {
        feedbackRepositorySql.softDeleteById(feedbackId);
    }
}
