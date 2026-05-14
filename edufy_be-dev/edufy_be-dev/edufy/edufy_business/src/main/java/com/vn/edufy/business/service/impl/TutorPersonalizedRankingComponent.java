package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.config.AwsPersonalizeProperties;
import com.vn.edufy.business.domain.RecommendImpression;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.RecommendImpressionRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.common.enums.aws.Placement;
import com.vn.edufy.common.enums.aws.Variant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import software.amazon.awssdk.services.personalizeruntime.PersonalizeRuntimeClient;
import software.amazon.awssdk.services.personalizeruntime.model.GetPersonalizedRankingRequest;
import software.amazon.awssdk.services.personalizeruntime.model.GetPersonalizedRankingResponse;
import software.amazon.awssdk.services.personalizeruntime.model.PredictedItem;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static com.vn.edufy.business.service.impl.RecommendationCacheKeyUtil.buildCacheKey;

@Component
@RequiredArgsConstructor
@Slf4j
public class TutorPersonalizedRankingComponent {

    private static final int PR_INPUT_LIMIT = 500;

    private final PersonalizeRuntimeClient personalizeRuntimeClient;
    private final UserRepository<Tutor> tutorUserRepository;
    private final TutorRecommendationMetricsComponent metricsService;
    private final TutorRerankComponent rerankService;
    private final AwsPersonalizeProperties personalizeProperties;
    private final AbRouter abRouter;
    private final RecommendImpressionRepository recommendImpressionRepository;
    private final RecommendationCacheSupporter recommendationCacheSupporter;

    public String resolvePrCampaignArn(String studentId) {
        Variant v = abRouter.chooseVariant(studentId);
        return switch (v) {
            case A -> personalizeProperties.getPrCampaignArn().get(Variant.A.name());
            case B -> personalizeProperties.getPrCampaignArn().get(Variant.B.name());
        };
    }

    public Page<Tutor> rankTutorsForSearch(String userId,
                                           String sessionHeaderId,
                                           List<String> candidateTutorIds,
                                           Map<String, Object> params,
                                           Pageable pageable) {
        String prCampaignArn = resolvePrCampaignArn(userId);
        Variant variant = abRouter.chooseVariant(userId);
        String key = buildCacheKey(userId, Placement.SEARCH_PR, params, true);

        RecommendationCacheSupporter.PersonalizedRankingCache cached =
                recommendationCacheSupporter.resolvePersonalizedRanking(key);

        String recommendationId = cached != null ? cached.recommendationId : null;
        String variantName = cached != null && StringUtils.hasText(cached.variant) ? cached.variant : variant.name();
        String campaignArnForImpression = cached != null && StringUtils.hasText(cached.campaignArn)
                ? cached.campaignArn
                : prCampaignArn;

        List<String> orderedIds = cached != null && cached.itemIds != null ? cached.itemIds : List.of();
        List<Boolean> boostedFlags = cached != null && cached.boostedFlags != null
                ? cached.boostedFlags
                : List.of();

        boolean hasCachedRanking = !orderedIds.isEmpty();
        if (recommendationId == null) {
            recommendationId = recommendationCacheSupporter.resolveRecommendationId(sessionHeaderId);
        }

        if (!hasCachedRanking && (!StringUtils.hasText(prCampaignArn) || candidateTutorIds == null || candidateTutorIds.isEmpty())) {
            return Page.empty(pageable);
        }

        if (!hasCachedRanking) {
            List<PredictedItem> rankedItems = new ArrayList<>();
            for (int from = 0; from < candidateTutorIds.size(); from += PR_INPUT_LIMIT) {
                int to = Math.min(from + PR_INPUT_LIMIT, candidateTutorIds.size());
                List<String> batch = candidateTutorIds.subList(from, to);

                GetPersonalizedRankingRequest req = GetPersonalizedRankingRequest.builder()
                        .campaignArn(prCampaignArn)
                        .userId(userId)
                        .inputList(batch)
                        .build();

                GetPersonalizedRankingResponse resp =
                        personalizeRuntimeClient.getPersonalizedRanking(req);

                rankedItems.addAll(resp.personalizedRanking());
                recommendationId = resp.recommendationId();
            }

            if (rankedItems.isEmpty()) return Page.empty(pageable);

            List<String> rankedTutorIds = rankedItems.stream()
                    .map(PredictedItem::itemId).toList();

            Map<String, TutorRerankComponent.BoostSignal> signals =
                    tutorUserRepository.getUsersByIds(rankedTutorIds)
                            .stream()
                            .collect(Collectors.toMap(
                                    Tutor::getId,
                                    t -> new TutorRerankComponent.BoostSignal(
                                            t.getSubscriptionBoostWeight(),
                                            t.getAverageRating().floatValue(),
                                            t.getReviewCount().intValue()
                                    )
                            ));

            TutorRerankComponent.RerankResult rr =
                    rerankService.rerank(rankedItems, signals,
                            TutorRerankComponent.RerankConfig.defaultConfig());

            List<PredictedItem> finalItems = rr.items();
            boostedFlags = rr.boostedFlags();
            orderedIds = finalItems.stream().map(PredictedItem::itemId).toList();
            boostedFlags = boostedFlags == null
                    ? Collections.nCopies(orderedIds.size(), Boolean.FALSE)
                    : boostedFlags;

            recommendationCacheSupporter.cacheRecommendationId(sessionHeaderId, recommendationId);
            recommendationCacheSupporter.cachePersonalizedRanking(key,
                    new RecommendationCacheSupporter.PersonalizedRankingCache(
                            prCampaignArn,
                            variantName,
                            recommendationId,
                            orderedIds,
                            boostedFlags
                    ));
        }

        int fromIndex = Math.toIntExact(pageable.getOffset());
        if (fromIndex >= orderedIds.size()) {
            return Page.empty(pageable);
        }
        int toIndex = Math.min(fromIndex + pageable.getPageSize(), orderedIds.size());

        List<String> pageItemIds = orderedIds.subList(fromIndex, toIndex);
        List<Boolean> pageBoostFlags = boostedFlags.size() >= toIndex
                ? boostedFlags.subList(fromIndex, toIndex)
                : Collections.nCopies(pageItemIds.size(), Boolean.FALSE);

        Map<String, Tutor> tutorById =
                tutorUserRepository.getUsersByIds(pageItemIds)
                        .stream()
                        .collect(Collectors.toMap(Tutor::getId, t -> t));

        List<Tutor> result = new ArrayList<>();
        for (String itemId : pageItemIds) {
            Tutor t = tutorById.get(itemId);
            if (t != null) result.add(t);
        }

        metricsService.recordRecommendations(sessionHeaderId, pageItemIds, pageBoostFlags);

        if (StringUtils.hasText(recommendationId)) {
            recommendImpressionRepository.save(
                    RecommendImpression.builder()
                            .userId(userId)
                            .variant(variantName)
                            .campaignArn(campaignArnForImpression)
                            .recommendationId(recommendationId)
                            .itemIds(String.join("|", pageItemIds))
                            .build()
            );
        }

        return new PageImpl<>(result, pageable, orderedIds.size());
    }
}
