package com.vn.edufy.business.repository;

import jakarta.annotation.Nullable;

public interface TutorMetricsRepository {
    @Nullable
    Object[] getSessionMetrics(String tutorId);

    @Nullable
    Object[] getRevenueMetrics(String tutorId);

    @Nullable
    Long getFavouriteCount(String tutorId);
}
