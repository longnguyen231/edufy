package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Feedback;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.feedback.*;
import com.vn.edufy.business.repository.*;
import com.vn.edufy.business.service.FeedbackService;
import com.vn.edufy.common.enums.aws.UserEventType;
import com.vn.edufy.common.enums.session.Status;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class FeedbackServiceImpl implements FeedbackService {

    private final UserRepository<Student> userStudentRepository;
    private final UserRepository<Tutor> userTutorRepository;
    private final FeedbackRepository feedbackRepository;
    private final StudentRepository studentRepository;
    private final TutorRepository tutorRepository;
    private final InteractionPublisher interactionPublisher;
    private final SessionRepository sessionRepository;

    @Override
    public Feedback createFeedbackForTutor(FeedbackCreateDTO feedbackDTO, String sessionId, String sessionHeaderId) {
        var session = sessionRepository.findSessionById(sessionId);
        if(session == null){
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy buổi học",
                    HttpStatus.NOT_FOUND);
        }
        if (feedbackRepository.existsBySessionId(sessionId)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học này đã được đánh giá, không thể gửi thêm phản hồi.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (session.getStatus() != Status.COMPLETED) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Chỉ có thể phản hồi cho các buổi học đã hoàn thành",
                    HttpStatus.BAD_REQUEST);
        }
        String tutorId = session.getTutorId();
        var student = userStudentRepository.getUserByAccountId(feedbackDTO.getStudentAccId());
        if(student == null){
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy học sinh",
                    HttpStatus.NOT_FOUND);
        }
        var tutor = userTutorRepository.getUserById(tutorId).orElseThrow(() ->  new BusinessException(
                HttpStatus.NOT_FOUND.value(),
                "Không tìm thấy gia sư",
                HttpStatus.NOT_FOUND));
        Feedback feedback = Feedback.builder()
                .star(feedbackDTO.getStar())
                .content(feedbackDTO.getContent())
                .tutorId(tutor.getId())
                .studentId(student.getId())
                .sessionId(sessionId)
                .build();
        Feedback savedFeedback = feedbackRepository.save(feedback);
        interactionPublisher.publish(student.getId(), tutor.getId(), sessionHeaderId, UserEventType.RATE_ITEM, feedbackDTO.getStar());
        if (feedbackDTO.getContent() != null && !feedbackDTO.getContent().isEmpty()) {
            interactionPublisher.publish(student.getId(), tutor.getId(), sessionHeaderId, UserEventType.FEEDBACK, null);
        }
        return savedFeedback;
    }

    @Override
    public Feedback modifyFeedbackForTutor(FeedbackModifyDTO feedbackDTO, String sessionHeaderId) {
        var existingFeedback = feedbackRepository.getFeedbackById(feedbackDTO.getId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy phản hồi",
                        HttpStatus.NOT_FOUND));
        existingFeedback.setStar(feedbackDTO.getStar());
        existingFeedback.setContent(feedbackDTO.getContent());
        interactionPublisher.publish(existingFeedback.getStudentId(), existingFeedback.getTutorId(), sessionHeaderId, UserEventType.RATE_ITEM, feedbackDTO.getStar());
        if (feedbackDTO.getContent() != null && !feedbackDTO.getContent().isEmpty()) {
            interactionPublisher.publish(existingFeedback.getStudentId(), existingFeedback.getTutorId(), sessionHeaderId, UserEventType.FEEDBACK, null);
        }
        return feedbackRepository.save(existingFeedback);
    }

    @Override
    public Page<FeedbackDTO> getFeedbackByTutorId(FeedbackSearchDTO feedbackSearchDTO) {
        Pageable pageable = feedbackSearchDTO.toPageable();
        var feedbacks = feedbackRepository.getFeedbackByTutorId(pageable, feedbackSearchDTO.getTutorId());
        return mapFeedbackPage(feedbacks);
    }

    @Override
    public Page<FeedbackDTO> search(Pageable pageable, FeedbackSearchCriteriaDTO criteria) {
        var feedbacks = feedbackRepository.search(pageable, criteria);
        return mapFeedbackPage(feedbacks);
    }

    @Override
    public AdminFeedbackAggregateDTO searchAdmin(FeedbackSearchCriteriaDTO criteria, int page, int size, String sort) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 200), buildSort(sort));
        Page<FeedbackDTO> feedbacks = search(pageable, criteria);
        FeedbackSummaryMetricsDTO summary = getSummary(criteria);
        java.util.List<TutorFeedbackMetricDTO> tutorMetrics = getTutorMetrics(FeedbackSearchCriteriaDTO.builder().build());
        Map<String, String> tutorNames = resolveTutorNames(tutorMetrics);
        java.util.List<TutorFeedbackMetricViewDTO> positive = tutorMetrics.stream()
                .sorted(java.util.Comparator.comparingDouble(TutorFeedbackMetricDTO::getAverage).reversed())
                .limit(5)
                .map(tm -> toMetricView(tm, tutorNames))
                .toList();
        java.util.List<TutorFeedbackMetricViewDTO> negative = tutorMetrics.stream()
                .sorted(java.util.Comparator.comparingDouble(TutorFeedbackMetricDTO::getAverage))
                .limit(5)
                .map(tm -> toMetricView(tm, tutorNames))
                .toList();
        return AdminFeedbackAggregateDTO.builder()
                .feedbackPage(feedbacks)
                .summary(summary)
                .topPositive(positive)
                .topNegative(negative)
                .build();
    }

    @Override
    public FeedbackAvgDTO getFeedbackAverage(String tutorId) {
        var feedbacks = feedbackRepository.getFeedbackByTutorId(
                Pageable.unpaged(),
                tutorId
        );
        int total = feedbacks.getTotalElements() > Integer.MAX_VALUE ? Integer.MAX_VALUE : (int) feedbacks.getTotalElements();
        double average = feedbacks.getContent().stream()
                .mapToInt(f -> f.getStar().intValue())
                .average()
                .orElse(0.0);

        // Group by star rating using intValue to avoid BigDecimal scale issues
        Map<Integer, Long> ratingDistribution = feedbacks.getContent().stream()
                .collect(Collectors.groupingBy(f -> f.getStar().intValue(), Collectors.counting()));

        return FeedbackAvgDTO.builder()
                .tutorId(tutorId)
                .total(total)
                .average(average)
                .ratingDistribution(StarCount.builder()
                        .one(ratingDistribution.getOrDefault(1, 0L).intValue())
                        .two(ratingDistribution.getOrDefault(2, 0L).intValue())
                        .three(ratingDistribution.getOrDefault(3, 0L).intValue())
                        .four(ratingDistribution.getOrDefault(4, 0L).intValue())
                        .five(ratingDistribution.getOrDefault(5, 0L).intValue())
                        .build())
                .build();
    }

    @Override
    public FeedbackSummaryMetricsDTO getSummary(FeedbackSearchCriteriaDTO criteria) {
        return feedbackRepository.summarize(criteria);
    }

    @Override
    public FeedbackDTO getFeedbackBySessionId(String sessionId) {
        var feedback = feedbackRepository.getFeedbackBySessionId(sessionId).orElse(null);
        if (feedback == null) {
            return null;
        }
        var student = userStudentRepository.getUserById(feedback.getStudentId()).orElse(null);
        return FeedbackDTO.builder()
                .id(feedback.getId())
                .createdDate(feedback.getCreatedDate())
                .content(feedback.getContent())
                .star(feedback.getStar())
                .studentAccId(student != null ? student.getAccountId() : null)
                .studentUsername(student != null ? student.getUsername() : null)
                .avatarUrl(student != null ? student.getAvatar() : null)
                .build();
    }

    @Override
    public java.util.List<TutorFeedbackMetricDTO> getTutorMetrics(FeedbackSearchCriteriaDTO criteria) {
        return feedbackRepository.aggregateByTutor(criteria);
    }

    @Override
    @Transactional
    public void deleteFeedback(String feedbackId) {
        feedbackRepository.getFeedbackById(feedbackId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Feedback not found",
                        HttpStatus.NOT_FOUND));
        feedbackRepository.deleteFeedback(feedbackId);
    }

    private Page<FeedbackDTO> mapFeedbackPage(Page<Feedback> feedbacks) {
        Set<String> studentIds = feedbacks.getContent().stream()
                .map(Feedback::getStudentId)
                .collect(Collectors.toSet());
        Map<String, Student> studentMap = studentRepository.getStudentByIds(studentIds)
                .stream()
                .collect(Collectors.toMap(Student::getId, Function.identity()));
        return feedbacks.map(f -> {
            Student student = studentMap.get(f.getStudentId());
            return FeedbackDTO.builder()
                    .id(f.getId())
                    .createdDate(f.getCreatedDate())
                    .content(f.getContent())
                    .avatarUrl(student != null ? student.getAvatar() : null)
                    .studentAccId(student != null ? student.getAccountId() : null)
                    .studentUsername(student != null ? student.getUsername() : null)
                    .star(f.getStar())
                    .build();
        });
    }

    private Map<String, String> resolveTutorNames(java.util.List<TutorFeedbackMetricDTO> tutorMetrics) {
        Set<String> tutorIds = tutorMetrics.stream()
                .map(TutorFeedbackMetricDTO::getTutorId)
                .collect(Collectors.toSet());
        return tutorRepository.getTutorByIdsIncludingDeleted(tutorIds)
                .stream()
                .collect(Collectors.toMap(
                        Tutor::getId,
                        this::resolveTutorName
                ));
    }

    private String resolveTutorName(Tutor tutor) {
        String fullName = String.format("%s %s",
                        tutor.getLastName() == null ? "" : tutor.getLastName(),
                        tutor.getFirstName() == null ? "" : tutor.getFirstName()
                )
                .trim();
        if (!fullName.isBlank()) {
            return fullName;
        }
        if (tutor.getUsername() != null && !tutor.getUsername().isBlank()) {
            return tutor.getUsername();
        }
        return tutor.getId();
    }

    private TutorFeedbackMetricViewDTO toMetricView(TutorFeedbackMetricDTO metric, Map<String, String> tutorNames) {
        return TutorFeedbackMetricViewDTO.builder()
                .tutorId(metric.getTutorId())
                .tutorName(tutorNames.getOrDefault(metric.getTutorId(), metric.getTutorId()))
                .total(metric.getTotal())
                .average(metric.getAverage())
                .goodCount(metric.getGoodCount())
                .badCount(metric.getBadCount())
                .build();
    }

    private Sort buildSort(String sortParam) {
        if (!StringUtils.hasText(sortParam)) {
            return Sort.by(Sort.Order.desc("createdDate"));
        }
        String[] parts = sortParam.split(",");
        String property = parts[0].trim();
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, property));
    }

}
