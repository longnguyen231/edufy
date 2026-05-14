package com.vn.edufy.business.repository.admin;

import com.vn.edufy.business.dto.admin.revenue.*;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AdminRevenueReadRepository {
    RevenueTotalsDTO computeTotals(LocalDate from, LocalDate to);

    List<RevenueSeriesPointDTO> buildTimeSeries(LocalDate from, LocalDate to, RevenueGroupByDTO groupBy);

    List<RevenueChartPointDTO> buildTimeSeries(LocalDate from, LocalDate to);

    List<RevenueDistributionSliceDTO> buildDistribution(LocalDate from, LocalDate to);

    Page<StudentRevenueRowDTO> listStudentRevenues(RevenueTableCriteriaDTO criteria, Pageable pageable);

    Page<TutorRevenueRowDTO> listTutorRevenues(RevenueTableCriteriaDTO criteria, Pageable pageable);

    Page<PackageRevenueRowDTO> listPackageRevenues(RevenueTableCriteriaDTO criteria, Pageable pageable);

    Page<SessionRevenueRowDTO> listSessionRevenues(RevenueTableCriteriaDTO criteria, Pageable pageable);
}
