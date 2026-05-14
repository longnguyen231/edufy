package com.vn.edufy.business.service.admin;

import com.vn.edufy.business.dto.admin.revenue.*;
import org.springframework.data.domain.Page;

public interface AdminRevenueService {
    RevenueSummaryDTO getSummary(RevenueFilterDTO filter);

    RevenueChartDTO getChart(RevenueFilterDTO filter);

    RevenueTimeSeriesResponseDTO getTimeSeries(RevenueTimeSeriesFilterDTO filter);

    RevenueComparisonResponseDTO getComparison(RevenueComparisonFilterDTO filter);

    Page<StudentRevenueRowDTO> listStudentRevenues(RevenueTableCriteriaDTO criteria);

    Page<TutorRevenueRowDTO> listTutorRevenues(RevenueTableCriteriaDTO criteria);

    Page<PackageRevenueRowDTO> listPackageRevenues(RevenueTableCriteriaDTO criteria);

    Page<SessionRevenueRowDTO> listSessionRevenues(RevenueTableCriteriaDTO criteria);

    byte[] export(RevenueExportRequestDTO request);
}
