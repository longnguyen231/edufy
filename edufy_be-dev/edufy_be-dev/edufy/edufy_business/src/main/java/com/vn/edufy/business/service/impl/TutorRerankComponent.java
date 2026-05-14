package com.vn.edufy.business.service.impl;

import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.personalizeruntime.model.PredictedItem;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Light business rerank on top of AWS Personalize scores.
 * <p>
 * finalScore = personalizeScore * (1 + alpha * boostNorm)
 * boostNorm in [0,1], computed from boostWeight.
 * <p>
 * Quality gate:
 * - only boost if avgRating >= minAvgRating AND feedbackCount >= minFeedbackCount.
 * <p>
 * boostedFlags indicates items boosted by this rerank (not promotions).
 */
@Component
public class TutorRerankComponent {

    public RerankResult rerank(
            List<PredictedItem> predictedItems,
            Map<String, BoostSignal> signalsByTutor,
            RerankConfig config
    ) {
        if (predictedItems == null || predictedItems.isEmpty()) {
            return RerankResult.empty();
        }
        if (signalsByTutor == null) signalsByTutor = Map.of();
        if (config == null) config = RerankConfig.defaultConfig();

        // 1) Determine min/max boost weight for normalization
        float minW = config.minBoostWeight();
        float maxW = config.maxBoostWeight();

        if (minW <= 0 || maxW <= 0 || minW >= maxW) {
            // compute from available signals
            float computedMin = Float.MAX_VALUE;
            float computedMax = Float.MIN_VALUE;
            for (BoostSignal s : signalsByTutor.values()) {
                if (s == null) continue;
                float w = s.boostWeight();
                if (w > 0) {
                    computedMin = Math.min(computedMin, w);
                    computedMax = Math.max(computedMax, w);
                }
            }
            if (computedMin == Float.MAX_VALUE || computedMax == Float.MIN_VALUE || computedMin >= computedMax) {
                // fallback if no valid weights
                computedMin = 0f;
                computedMax = 1f;
            }
            minW = computedMin;
            maxW = computedMax;
        }

        final float finalMinW = minW;
        final float finalMaxW = maxW;

        // 2) Compute final score per item
        List<ScoredItem> scored = new ArrayList<>(predictedItems.size());
        for (int idx = 0; idx < predictedItems.size(); idx++) {
            PredictedItem item = predictedItems.get(idx);
            String tutorId = item.itemId();

            double personalizeScore = item.score() == null ? 0.0 : item.score();

            BoostSignal signal = signalsByTutor.get(tutorId);

//            boolean eligible =
//                    signal != null
//                            && signal.boostWeight() > 0
//                            && signal.avgRating() >= config.minAvgRating()
//                            && signal.feedbackCount() >= config.minFeedbackCount();

            double boostNorm = 0.0;
            float boostWeight = signal != null ? signal.boostWeight() : 0f;
//            if (eligible) {
                boostNorm = normalize(boostWeight, finalMinW, finalMaxW);
//            }

            // alpha small 0.1-0.3; cap to avoid flipping relevance too much
            double boostFactor = config.alpha() * boostNorm;
            boostFactor = Math.min(boostFactor, config.boostCap()); // cap is "extra %" not multiplier

            double finalScore = personalizeScore * (1.0 + boostFactor);

//            boolean boostedByRerank = eligible && boostNorm > 0;
            boolean boostedByRerank = boostNorm > 0;
            scored.add(new ScoredItem(item, personalizeScore, finalScore, boostedByRerank, idx));
        }

        // 3) Sort by finalScore desc; tie-breaker by personalizeScore desc; then keep stable order
        scored.sort(
                Comparator.comparingDouble(ScoredItem::finalScore).reversed()
                        .thenComparing(Comparator.comparingDouble(ScoredItem::personalizeScore).reversed())
                        .thenComparingInt(ScoredItem::originalIndex)
        );

        // 4) Cut topK if configured
        if (config.topK() > 0 && scored.size() > config.topK()) {
            scored = scored.subList(0, config.topK());
        }

        // 5) Build outputs
        List<PredictedItem> rerankedItems = scored.stream()
                .map(ScoredItem::item)
                .collect(Collectors.toList());

        List<Boolean> boostedFlags = scored.stream()
                .map(ScoredItem::boostedByRerank)
                .collect(Collectors.toList());

        return new RerankResult(rerankedItems, boostedFlags);
    }

    private static double normalize(float weight, float minW, float maxW) {
        if (maxW <= minW) return 0.0;
        double v = (weight - minW) / (double) (maxW - minW);
        if (v < 0) return 0.0;
        if (v > 1) return 1.0;
        return v;
    }

    // ====== DTOs / Configs ======

    public record BoostSignal(
            float boostWeight,   // ex: 5, 10, 15 from subscription snapshot
            float avgRating,     // ex: 4.2
            int feedbackCount    // ex: 12
    ) {
    }

    public record RerankConfig(
            float alpha,            // how strong boost is (0.1-0.3)
            float boostCap,         // cap for alpha*boostNorm (0.3 => max +30%)
            float minBoostWeight,   // if <=0 => auto-compute
            float maxBoostWeight,   // if <=0 => auto-compute
            float minAvgRating,     // quality gate
            int minFeedbackCount,   // quality gate
            int topK                // <=0 keep all, else cut topK
    ) {
        public static RerankConfig defaultConfig() {
            return new RerankConfig(
                    0.1f,   // alpha
                    0.3f,   // cap extra percent
                    5f,     // min boost (your tiers)
                    15f,    // max boost
                    1.0f,   // min rating
                    1,      // min feedback
                    0       // keep all
            );
        }
    }

    public record RerankResult(
            List<PredictedItem> items,
            List<Boolean> boostedFlags
    ) {
        public static RerankResult empty() {
            return new RerankResult(List.of(), List.of());
        }
    }

    private record ScoredItem(
            PredictedItem item,
            double personalizeScore,
            double finalScore,
            boolean boostedByRerank,
            int originalIndex
    ) {
    }
}
