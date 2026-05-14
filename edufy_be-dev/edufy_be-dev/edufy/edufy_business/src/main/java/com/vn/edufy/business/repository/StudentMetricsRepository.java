package com.vn.edufy.business.repository;

import jakarta.annotation.Nullable;
public interface StudentMetricsRepository {
    @Nullable
    Object[] getSessionMetrics(String studentId);

    @Nullable
    Object[] getAmountMetrics(String studentId);

    @Nullable
    Long getFavouriteCount(String studentId);
}
