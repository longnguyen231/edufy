package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.config.AwsPersonalizeProperties;
import com.vn.edufy.business.domain.RecommendImpression;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.aws.UserEvent;
import com.vn.edufy.business.repository.RecommendImpressionRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.RecommendationService;
import com.vn.edufy.common.enums.aws.UserEventType;
import com.vn.edufy.common.enums.aws.Variant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import software.amazon.awssdk.awscore.exception.AwsServiceException;
import software.amazon.awssdk.services.personalizeevents.PersonalizeEventsClient;
import software.amazon.awssdk.services.personalizeevents.model.Event;
import software.amazon.awssdk.services.personalizeevents.model.PutEventsRequest;
import software.amazon.awssdk.services.personalizeruntime.PersonalizeRuntimeClient;
import software.amazon.awssdk.services.personalizeruntime.model.GetRecommendationsRequest;
import software.amazon.awssdk.services.personalizeruntime.model.GetRecommendationsResponse;
import software.amazon.awssdk.services.personalizeruntime.model.PredictedItem;
import software.amazon.awssdk.services.personalizeruntime.model.Promotion;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class RecommendationServiceImpl implements RecommendationService {
    private final PersonalizeEventsClient personalizeEventsClient;
    private final PersonalizeRuntimeClient personalizeRuntimeClient;
    private final UserRepository<Tutor> tutorUserRepository;
    private final UserRepository<Student> studentUserRepository;
    private final AwsPersonalizeProperties personalizeProperties;
    private final TutorRecommendationMetricsComponent tutorRecommendationMetricsComponent;
    private final TutorRerankComponent rerankComponent;
    private final AbRouter abRouter;
    private final RecommendImpressionRepository recommendImpressionRepository;
    private final RecommendationCacheSupporter recommendationCacheSupporter;
    private static final String PREMIUM_SLOT = "premium-slot";

    private String resolveUpCampaignArn(String studentId) {
        Variant v = abRouter.chooseVariant(studentId);
        return switch (v) {
            case A -> personalizeProperties.getUpCampaignArn().get(Variant.A.name());
            case B -> personalizeProperties.getUpCampaignArn().get(Variant.B.name());
        };
    }

    @Override
    public List<Tutor> getRecommendedTutors(String studentAccId, String sessionHeaderId) {
        List<Tutor> recommendedTutors = new ArrayList<>();
        var currentStudent = studentUserRepository.getUserByAccountId(studentAccId);
        String studentId = currentStudent != null ? currentStudent.getId() : studentAccId;
        String upCampaignArn = resolveUpCampaignArn(studentId);
        Variant variant = abRouter.chooseVariant(studentId);
        String filterArn = personalizeProperties.getFilterArn();
        if (!StringUtils.hasText(upCampaignArn)) {
            log.warn("AWS Personalize campaign ARN is not configured. Cannot fetch recommendations.");
            return recommendedTutors;
        }

        try {
            int percentPromoted = 10; // 10% of 20 => ~2 slot PREMIUM tutors
            int numResults = 20;

            Promotion premiumPromotion = Promotion.builder()
                    .name(PREMIUM_SLOT)
                    .filterArn(filterArn)
                    .percentPromotedItems(percentPromoted)
                    .build();

            GetRecommendationsRequest request = GetRecommendationsRequest.builder()
                    .campaignArn(upCampaignArn)
                    .userId(studentId)
                    .numResults(numResults)
                    .promotions(List.of(premiumPromotion))
                    .build();

            GetRecommendationsResponse response = personalizeRuntimeClient.getRecommendations(request);
            List<PredictedItem> items = response.itemList();
            List<String> tutorIds = items.stream()
                    .map(PredictedItem::itemId)
                    .toList();


            Map<String, TutorRerankComponent.BoostSignal> boostSignal =
                    tutorUserRepository.getUsersByIds(tutorIds)
                            .stream()
                            .filter(Objects::nonNull)
                            .collect(Collectors.toMap(
                                    Tutor::getId,
                                    t -> new TutorRerankComponent.BoostSignal(
                                            t.getSubscriptionBoostWeight() != null ? t.getSubscriptionBoostWeight() : 0,
                                            t.getAverageRating() != null ? t.getAverageRating().floatValue() : 0f,
                                            t.getReviewCount() != null ? t.getReviewCount().intValue() : 0
                                    )
                            ));

            TutorRerankComponent.RerankResult rerankedResult =
                    rerankComponent.rerank(items, boostSignal, TutorRerankComponent.RerankConfig.defaultConfig());


            List<PredictedItem> rerankedItems = rerankedResult.items();
            List<Boolean> boostedFlags = rerankedResult.boostedFlags();

            Map<String, Tutor> tutorById =
                    tutorUserRepository.getUsersByIds(
                            rerankedItems.stream().map(PredictedItem::itemId).toList()
                    ).stream().collect(Collectors.toMap(Tutor::getId, t -> t));

            for (PredictedItem pi : rerankedItems) {
                Tutor t = tutorById.get(pi.itemId());
                if (t != null) recommendedTutors.add(t);
            }

            tutorRecommendationMetricsComponent.recordRecommendations(
                    sessionHeaderId,
                    rerankedItems.stream().map(PredictedItem::itemId).toList(),
                    boostedFlags
            );
            String recommendationId = response.recommendationId();
            recommendImpressionRepository.save(RecommendImpression.builder()
                    .userId(studentId)
                    .variant(variant.name())
                    .campaignArn(upCampaignArn)
                    .recommendationId(recommendationId)
                    .itemIds(String.join("|", tutorIds))
                    .build());
            recommendationCacheSupporter.cacheRecommendationId(sessionHeaderId, recommendationId);
        } catch (AwsServiceException e) {
            log.error("Failed to fetch recommendations from Personalize", e);
        }

        return recommendedTutors;
    }

    @Override
    public void putEvents(UserEvent event) {
        String trackingId = personalizeProperties.getTrackingId();
        if (!StringUtils.hasText(trackingId)) {
            log.warn("AWS Personalize trackingId is not configured. Skip sending event: {}", event);
            return;
        }

        String sessionId = StringUtils.hasText(event.getSessionId())
                ? event.getSessionId()
                : UUID.randomUUID().toString();

        String recommendationId = recommendationCacheSupporter.resolveRecommendationId(sessionId);

        Event.Builder eventBuilder = Event.builder()
                .eventId(UUID.randomUUID().toString())
                .eventType(event.getEventType().name())
                .itemId(event.getItemId())
                .sentAt(event.getTimestamp() != null ? event.getTimestamp() : Instant.now());

        double eventValue = event.getEventType() == UserEventType.RATE_ITEM ? event.getEventValue().doubleValue() : 0.0;
        eventBuilder.eventValue((float) eventValue);

        try {
            PutEventsRequest putEventsRequest = PutEventsRequest.builder()
                    .trackingId(trackingId)
                    .userId(event.getUserId())
                    .sessionId(sessionId)
                    .eventList(eventBuilder
                            .recommendationId(recommendationId)
                            .build())
                    .build();

            personalizeEventsClient.putEvents(putEventsRequest);
            log.info("Successfully put event to Personalize: userId={}, itemId={}, eventType={}, sessionId={}",
                    event.getUserId(), event.getItemId(), event.getEventType(), sessionId);
        } catch (AwsServiceException ex) {
            log.error("Failed to put event to Personalize", ex);
            throw ex;
        }
    }
}
