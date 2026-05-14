package com.vn.edufy.business.service.admin.impl;

import com.vn.edufy.business.dto.admin.revenue.*;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.repository.admin.AdminRevenueReadRepository;
import com.vn.edufy.business.service.admin.AdminRevenueService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class AdminRevenueServiceImpl implements AdminRevenueService {

    private static final int DEFAULT_SIZE = 20;
    private final AdminRevenueReadRepository revenueReadRepository;
    private final ExcelExportPort excelExportPort;

    @Override
    public RevenueSummaryDTO getSummary(RevenueFilterDTO filter) {
        List<RevenueKpiDTO> periods = new ArrayList<>();
        periods.add(buildKpi("week", resolveRange(RevenueRangeDTO.WEEK, null, null)));
        periods.add(buildKpi("month", resolveRange(RevenueRangeDTO.MONTH, null, null)));
        periods.add(buildKpi("quarter", resolveRange(RevenueRangeDTO.QUARTER, null, null)));
        periods.add(buildKpi("year", resolveRange(RevenueRangeDTO.YEAR, null, null)));

        DateRange baseRange = resolveRange(filter.safeRange(), filter.getFrom(), filter.getTo());
        List<RevenueDistributionSliceDTO> distribution = revenueReadRepository.buildDistribution(baseRange.from(), baseRange.to());
        distribution.sort(Comparator.comparing(RevenueDistributionSliceDTO::getAmount).reversed());
        return RevenueSummaryDTO.builder()
                .periods(periods)
                .distribution(distribution)
                .generatedAt(Instant.now())
                .build();
    }

    @Override
    public RevenueChartDTO getChart(RevenueFilterDTO filter) {
        DateRange range = resolveRange(filter.safeRange(), filter.getFrom(), filter.getTo());
        return RevenueChartDTO.builder()
                .range(filter.safeRange())
                .from(range.from())
                .to(range.to())
                .points(revenueReadRepository.buildTimeSeries(range.from(), range.to()))
                .distribution(revenueReadRepository.buildDistribution(range.from(), range.to()))
                .build();
    }

    @Override
    public RevenueTimeSeriesResponseDTO getTimeSeries(RevenueTimeSeriesFilterDTO filter) {
        RevenueRangeWindowDTO window = resolveWindow(filter.getRange(), filter.getGroupBy(), filter.getFrom(), filter.getTo());
        return RevenueTimeSeriesResponseDTO.builder()
                .range(window)
                .series(revenueReadRepository.buildTimeSeries(window.getFrom(), window.getTo(), window.getGroupBy()))
                .build();
    }

    @Override
    public RevenueComparisonResponseDTO getComparison(RevenueComparisonFilterDTO filter) {
        RevenueRangeWindowDTO window = resolveWindow(filter.getRange(), filter.getGroupBy(), filter.getFrom(), filter.getTo());
        RevenueRangeWindowDTO compareWindow = switch (filter.getCompareTo() == null ? RevenueCompareToDTO.PREVIOUS_PERIOD : filter.getCompareTo()) {
            case PREVIOUS_PERIOD -> previousPeriod(window);
            case PREVIOUS_YEAR -> RevenueRangeWindowDTO.builder()
                    .from(window.getFrom().minusYears(1))
                    .to(window.getTo().minusYears(1))
                    .groupBy(window.getGroupBy())
                    .build();
        };

        List<RevenueSeriesPointDTO> currentSeries = revenueReadRepository.buildTimeSeries(window.getFrom(), window.getTo(), window.getGroupBy());
        List<RevenueSeriesPointDTO> previousSeries = revenueReadRepository.buildTimeSeries(compareWindow.getFrom(), compareWindow.getTo(), compareWindow.getGroupBy());

        RevenueAggregateDTO current = toAggregate(revenueReadRepository.computeTotals(window.getFrom(), window.getTo()));
        RevenueAggregateDTO previous = toAggregate(revenueReadRepository.computeTotals(compareWindow.getFrom(), compareWindow.getTo()));
        RevenueDeltaDTO delta = buildDelta(current, previous);

        return RevenueComparisonResponseDTO.builder()
                .range(window)
                .compareRange(compareWindow)
                .current(current)
                .previous(previous)
                .delta(delta)
                .currentSeries(currentSeries)
                .compareSeries(previousSeries)
                .growthKpis(buildGrowthKpis(currentSeries, window.getGroupBy()))
                .build();
    }

    @Override
    public Page<StudentRevenueRowDTO> listStudentRevenues(RevenueTableCriteriaDTO criteria) {
        Pageable pageable = buildPageable(criteria, Sort.by(Sort.Order.desc("netRevenue")));
        return revenueReadRepository.listStudentRevenues(applyDefaults(criteria), pageable);
    }

    @Override
    public Page<TutorRevenueRowDTO> listTutorRevenues(RevenueTableCriteriaDTO criteria) {
        Pageable pageable = buildPageable(criteria, Sort.by(Sort.Order.desc("netRevenue")));
        return revenueReadRepository.listTutorRevenues(applyDefaults(criteria), pageable);
    }

    @Override
    public Page<PackageRevenueRowDTO> listPackageRevenues(RevenueTableCriteriaDTO criteria) {
        Pageable pageable = buildPageable(criteria, Sort.by(Sort.Order.desc("totalRevenue")));
        return revenueReadRepository.listPackageRevenues(applyDefaults(criteria), pageable);
    }

    @Override
    public Page<SessionRevenueRowDTO> listSessionRevenues(RevenueTableCriteriaDTO criteria) {
        Pageable pageable = buildPageable(criteria, Sort.by(Sort.Order.desc("date")));
        return revenueReadRepository.listSessionRevenues(applyDefaults(criteria), pageable);
    }

    @Override
    public byte[] export(RevenueExportRequestDTO request) {
        String type = (request.getType() == null ? "" : request.getType().trim().toLowerCase());
        RevenueTableCriteriaDTO criteria = applyDefaults(request.getCriteria());
        Pageable pageable = PageRequest.of(0, 1000);
        ExcelExportPort.ExcelExportRequest.ExcelExportRequestBuilder builder = ExcelExportPort.ExcelExportRequest.builder()
                .fileName("revenue.xlsx")
                .sheetName("Revenue")
                .title("Báo cáo tài chính doanh nghiệp")
                .companyName("Edufy")
                .reportPeriod(criteria.getFrom() + " - " + criteria.getTo());

        return switch (type) {
            case "students" -> {
                Page<StudentRevenueRowDTO> page = revenueReadRepository.listStudentRevenues(criteria, pageable);
                yield excelExportPort.exportRevenueReport(builder
                        .columns(List.of(
                                ExcelExportPort.Column.builder().header("Student ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Student Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Net Revenue").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                                ExcelExportPort.Column.builder().header("Total Revenue").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                                ExcelExportPort.Column.builder().header("Refunded").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                                ExcelExportPort.Column.builder().header("Sessions").type(ExcelExportPort.ColumnType.INTEGER).build(),
                        ExcelExportPort.Column.builder().header("Last Session").type(ExcelExportPort.ColumnType.DATE).build()
                        ))
                        .rows(Collections.singletonList(page.getContent().stream()
                                .map(row -> List.of(
                                        row.getStudentId(),
                                        row.getStudentName(),
                                        row.getNetRevenue(),
                                        row.getTotalRevenue(),
                                        row.getRefundedAmount(),
                                        row.getSessionCount(),
                                        row.getLastSessionDate()
                                ))
                                .toList()))
                        .build());
            }
            case "tutors" -> {
                Page<TutorRevenueRowDTO> page = revenueReadRepository.listTutorRevenues(criteria, pageable);
                yield excelExportPort.exportRevenueReport(builder
                        .columns(List.of(
                                ExcelExportPort.Column.builder().header("Tutor ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Tutor Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Net Revenue").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                                ExcelExportPort.Column.builder().header("Total Revenue").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                                ExcelExportPort.Column.builder().header("Refunded").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                                ExcelExportPort.Column.builder().header("Completed Sessions").type(ExcelExportPort.ColumnType.INTEGER).build(),
                                ExcelExportPort.Column.builder().header("Last Session").type(ExcelExportPort.ColumnType.DATE).build()
                        ))
                        .rows(Collections.singletonList(page.getContent().stream()
                                .map(row -> List.of(
                                        row.getTutorId(),
                                        row.getTutorName(),
                                        row.getNetRevenue(),
                                        row.getTotalRevenue(),
                                        row.getRefundedAmount(),
                                        row.getCompletedSessions(),
                                        row.getLastSessionDate()
                                ))
                                .toList()))
                        .build());
            }
            case "packages" -> {
                Page<PackageRevenueRowDTO> page = revenueReadRepository.listPackageRevenues(criteria, pageable);
                yield excelExportPort.exportRevenueReport(builder
                        .columns(List.of(
                                ExcelExportPort.Column.builder().header("Plan ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Plan Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Revenue").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                                ExcelExportPort.Column.builder().header("Purchases").type(ExcelExportPort.ColumnType.INTEGER).build(),
                                ExcelExportPort.Column.builder().header("Last Purchase").type(ExcelExportPort.ColumnType.DATE_TIME).build()
                        ))
                        .rows(Collections.singletonList(page.getContent().stream()
                                .map(row -> List.of(
                                        row.getPlanId(),
                                        row.getPlanName(),
                                        row.getTotalRevenue(),
                                        row.getPurchaseCount(),
                                        row.getLastPurchaseAt()
                                ))
                                .toList()))
                        .build());
            }
            case "sessions" -> {
                Page<SessionRevenueRowDTO> page = revenueReadRepository.listSessionRevenues(criteria, pageable);
                yield excelExportPort.exportRevenueReport(builder
                        .columns(List.of(
                                ExcelExportPort.Column.builder().header("Session ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Session Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Date").type(ExcelExportPort.ColumnType.DATE).build(),
                                ExcelExportPort.Column.builder().header("Tutor").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Student").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Price").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                                ExcelExportPort.Column.builder().header("Status").type(ExcelExportPort.ColumnType.TEXT).build(),
                                ExcelExportPort.Column.builder().header("Payment Status").type(ExcelExportPort.ColumnType.TEXT).build()
                        ))
                        .rows(Collections.singletonList(page.getContent().stream()
                                .map(row -> List.of(
                                        row.getSessionId(),
                                        row.getSessionName(),
                                        row.getDate(),
                                        row.getTutorName(),
                                        row.getStudentName(),
                                        row.getPrice(),
                                        row.getStatus(),
                                        row.getPaymentStatus()
                                ))
                                .toList()))
                        .build());
            }
            default -> excelExportPort.exportRevenueReport(builder.columns(List.of()).rows(List.of()).build());
        };
    }

    private RevenueKpiDTO buildKpi(String periodLabel, DateRange range) {
        RevenueTotalsDTO totals = revenueReadRepository.computeTotals(range.from(), range.to());
        BigDecimal sessionRevenue = safe(totals.getSessionRevenue());
        BigDecimal subscriptionRevenue = safe(totals.getSubscriptionRevenue());
        return RevenueKpiDTO.builder()
                .period(periodLabel)
                .from(range.from())
                .to(range.to())
                .sessionRevenue(sessionRevenue)
                .subscriptionRevenue(subscriptionRevenue)
                .netRevenue(sessionRevenue.add(subscriptionRevenue))
                .orderCount(totals.getOrderCount())
                .transactionCount(totals.getTransactionCount())
                .build();
    }

    private RevenueTableCriteriaDTO applyDefaults(RevenueTableCriteriaDTO criteria) {
        RevenueRangeDTO range = criteria != null && criteria.getRange() != null ? criteria.getRange() : RevenueRangeDTO.MONTH;
        LocalDate from = criteria != null ? criteria.getFrom() : null;
        LocalDate to = criteria != null ? criteria.getTo() : null;
        DateRange resolved = resolveRange(range, from, to);
        return RevenueTableCriteriaDTO.builder()
                .page(criteria != null ? criteria.getPage() : null)
                .size(criteria != null ? criteria.getSize() : null)
                .sort(criteria != null ? criteria.getSort() : null)
                .keyword(criteria != null ? criteria.getKeyword() : null)
                .range(range)
                .from(resolved.from())
                .to(resolved.to())
                .build();
    }

    private Pageable buildPageable(RevenueTableCriteriaDTO criteria, Sort fallbackSort) {
        int page = criteria != null && criteria.getPage() != null ? criteria.getPage() : 0;
        int size = criteria != null && criteria.getSize() != null ? criteria.getSize() : DEFAULT_SIZE;
        Sort sort = parseSort(criteria != null ? criteria.getSort() : null, fallbackSort);
        return PageRequest.of(page, size, sort);
    }

    private Sort parseSort(String sortParam, Sort fallback) {
        if (!StringUtils.hasText(sortParam)) {
            return fallback;
        }
        String[] parts = sortParam.split(",");
        String property = parts[0].trim();
        boolean asc = parts.length < 2 || !"desc".equalsIgnoreCase(parts[1].trim());
        return Sort.by(new Sort.Order(asc ? Sort.Direction.ASC : Sort.Direction.DESC, property));
    }

    private DateRange resolveRange(RevenueRangeDTO range, LocalDate from, LocalDate to) {
        RevenueRangeDTO safeRange = range == null ? RevenueRangeDTO.MONTH : range;
        LocalDate today = LocalDate.now();
        if (from != null || to != null) {
            LocalDate safeFrom = from != null ? from : (to != null ? to.minusMonths(1) : today.minusMonths(1));
            LocalDate safeTo = to != null ? to : today;
            if (safeFrom.isAfter(safeTo)) {
                // swap to ensure proper ordering
                LocalDate tmp = safeFrom;
                safeFrom = safeTo;
                safeTo = tmp;
            }
            return new DateRange(safeFrom, safeTo);
        }
        return switch (safeRange) {
            case WEEK -> new DateRange(today.minusDays(6), today);
            case MONTH -> new DateRange(today.with(TemporalAdjusters.firstDayOfMonth()), today);
            case QUARTER -> {
                int currentQuarter = (today.getMonthValue() - 1) / 3;
                Month quarterStartMonth = Month.of(currentQuarter * 3 + 1);
                yield new DateRange(LocalDate.of(today.getYear(), quarterStartMonth, 1), today);
            }
            case YEAR -> new DateRange(today.with(TemporalAdjusters.firstDayOfYear()), today);
            case CUSTOM -> new DateRange(
                    from != null ? from : today.minusMonths(1),
                    to != null ? to : today
            );
        };
    }

    private RevenueRangeWindowDTO resolveWindow(RevenueRangeDTO range, RevenueGroupByDTO groupBy, LocalDate from, LocalDate to) {
        DateRange resolved = resolveRange(range, from, to);
        RevenueGroupByDTO resolvedGroupBy = adjustGroupBy(groupBy, resolved.from(), resolved.to());
        return RevenueRangeWindowDTO.builder()
                .from(resolved.from())
                .to(resolved.to())
                .groupBy(resolvedGroupBy)
                .build();
    }

    private RevenueRangeWindowDTO previousPeriod(RevenueRangeWindowDTO window) {
        long days = ChronoUnit.DAYS.between(window.getFrom(), window.getTo());
        LocalDate previousTo = window.getFrom().minusDays(1);
        LocalDate previousFrom = previousTo.minusDays(days);
        return RevenueRangeWindowDTO.builder()
                .from(previousFrom)
                .to(previousTo)
                .groupBy(window.getGroupBy())
                .build();
    }

    private RevenueGroupByDTO adjustGroupBy(RevenueGroupByDTO requested, LocalDate from, LocalDate to) {
        RevenueGroupByDTO base = requested == null ? RevenueGroupByDTO.MONTH : requested;
        long days = ChronoUnit.DAYS.between(from, to);
        if (days > 365 && (base == RevenueGroupByDTO.DAY || base == RevenueGroupByDTO.WEEK)) {
            return RevenueGroupByDTO.MONTH;
        }
        if (days > 3 * 365 && base == RevenueGroupByDTO.MONTH) {
            return RevenueGroupByDTO.QUARTER;
        }
        if (days > 6 * 365 && base == RevenueGroupByDTO.QUARTER) {
            return RevenueGroupByDTO.YEAR;
        }
        return base;
    }

    private RevenueAggregateDTO toAggregate(RevenueTotalsDTO totals) {
        BigDecimal session = safe(totals.getSessionRevenue());
        BigDecimal subscription = safe(totals.getSubscriptionRevenue());
        return RevenueAggregateDTO.builder()
                .sessionRevenue(session)
                .subscriptionRevenue(subscription)
                .netRevenue(session.add(subscription))
                .build();
    }

    private RevenueDeltaDTO buildDelta(RevenueAggregateDTO current, RevenueAggregateDTO previous) {
        BigDecimal sessionDelta = current.getSessionRevenue().subtract(previous.getSessionRevenue());
        BigDecimal subscriptionDelta = current.getSubscriptionRevenue().subtract(previous.getSubscriptionRevenue());
        BigDecimal netDelta = current.getNetRevenue().subtract(previous.getNetRevenue());
        BigDecimal netRate = previous.getNetRevenue().compareTo(BigDecimal.ZERO) == 0
                ? null
                : netDelta.multiply(BigDecimal.valueOf(100)).divide(previous.getNetRevenue(), 2, RoundingMode.HALF_UP);
        return RevenueDeltaDTO.builder()
                .sessionDelta(sessionDelta)
                .subscriptionDelta(subscriptionDelta)
                .netDelta(netDelta)
                .netDeltaRate(netRate)
                .build();
    }

    private List<RevenueGrowthKpiDTO> buildGrowthKpis(List<RevenueSeriesPointDTO> series, RevenueGroupByDTO baseGroupBy) {
        List<RevenueGrowthKpiDTO> kpis = new ArrayList<>();
        RevenueGrowthKpiDTO mom = calculateGrowth(series, RevenueGroupByDTO.MONTH, "MoM");
        if (mom != null) {
            kpis.add(mom);
        }
        RevenueGrowthKpiDTO qoq = calculateGrowth(series, RevenueGroupByDTO.QUARTER, "QoQ");
        if (qoq != null) {
            kpis.add(qoq);
        }
        RevenueGrowthKpiDTO yoy = calculateGrowth(series, RevenueGroupByDTO.YEAR, "YoY");
        if (yoy != null) {
            kpis.add(yoy);
        }
        aggregateSeries(series, baseGroupBy).stream()
                .max(Comparator.comparing(RevenueSeriesPointDTO::getNetRevenue))
                .ifPresent(best -> kpis.add(RevenueGrowthKpiDTO.builder()
                        .label("Best period")
                        .bucket(best.getLabel())
                        .value(best.getNetRevenue())
                        .delta(null)
                        .deltaRate(null)
                        .build()));
        return kpis;
    }

    private RevenueGrowthKpiDTO calculateGrowth(List<RevenueSeriesPointDTO> series, RevenueGroupByDTO target, String label) {
        List<RevenueSeriesPointDTO> aggregated = aggregateSeries(series, target);
        if (aggregated.size() < 2) {
            return null;
        }
        RevenueSeriesPointDTO latest = aggregated.get(aggregated.size() - 1);
        RevenueSeriesPointDTO previous = aggregated.get(aggregated.size() - 2);
        BigDecimal delta = latest.getNetRevenue().subtract(previous.getNetRevenue());
        BigDecimal rate = previous.getNetRevenue().compareTo(BigDecimal.ZERO) == 0
                ? null
                : delta.multiply(BigDecimal.valueOf(100)).divide(previous.getNetRevenue(), 2, RoundingMode.HALF_UP);
        return RevenueGrowthKpiDTO.builder()
                .label(label)
                .bucket(latest.getLabel())
                .value(latest.getNetRevenue())
                .delta(delta)
                .deltaRate(rate)
                .build();
    }

    private List<RevenueSeriesPointDTO> aggregateSeries(List<RevenueSeriesPointDTO> series, RevenueGroupByDTO targetGroup) {
        Map<LocalDate, RevenueSeriesPointDTO> buckets = new HashMap<>();
        RevenueGroupByDTO groupBy = targetGroup == null ? RevenueGroupByDTO.MONTH : targetGroup;
        for (RevenueSeriesPointDTO point : series) {
            LocalDate normalized = normalizeBucket(point.getBucketStart(), groupBy);
            RevenueSeriesPointDTO aggregated = buckets.computeIfAbsent(normalized, k -> RevenueSeriesPointDTO.builder()
                    .bucketStart(k)
                    .sessionRevenue(BigDecimal.ZERO)
                    .subscriptionRevenue(BigDecimal.ZERO)
                    .build());
            aggregated.setSessionRevenue(safe(aggregated.getSessionRevenue()).add(safe(point.getSessionRevenue())));
            aggregated.setSubscriptionRevenue(safe(aggregated.getSubscriptionRevenue()).add(safe(point.getSubscriptionRevenue())));
        }
        return buckets.values().stream()
                .peek(p -> {
                    p.setBucket(formatBucket(p.getBucketStart(), groupBy));
                    p.setLabel(formatLabel(p.getBucketStart(), groupBy));
                })
                .sorted(Comparator.comparing(RevenueSeriesPointDTO::getBucketStart))
                .toList();
    }

    private LocalDate normalizeBucket(LocalDate bucket, RevenueGroupByDTO groupBy) {
        LocalDate date = bucket == null ? LocalDate.now() : bucket;
        return switch (groupBy) {
            case DAY -> date;
            case WEEK -> date.with(DayOfWeek.MONDAY);
            case MONTH -> date.with(TemporalAdjusters.firstDayOfMonth());
            case QUARTER -> date.with(date.getMonth().firstMonthOfQuarter()).withDayOfMonth(1);
            case YEAR -> date.with(TemporalAdjusters.firstDayOfYear());
        };
    }

    private String formatBucket(LocalDate bucket, RevenueGroupByDTO groupBy) {
        return switch (groupBy) {
            case DAY -> bucket.toString();
            case WEEK -> bucket.toString();
            case MONTH -> bucket.format(DateTimeFormatter.ofPattern("yyyy-MM"));
            case QUARTER -> bucket.getYear() + "-Q" + ((bucket.getMonthValue() - 1) / 3 + 1);
            case YEAR -> String.valueOf(bucket.getYear());
        };
    }

    private String formatLabel(LocalDate bucket, RevenueGroupByDTO groupBy) {
        return switch (groupBy) {
            case DAY -> bucket.format(DateTimeFormatter.ofPattern("dd MMM"));
            case WEEK -> "Tuần " + bucket.format(DateTimeFormatter.ofPattern("w/yyyy"));
            case MONTH -> bucket.format(DateTimeFormatter.ofPattern("MMM yyyy"));
            case QUARTER -> "Q" + ((bucket.getMonthValue() - 1) / 3 + 1) + " " + bucket.getYear();
            case YEAR -> String.valueOf(bucket.getYear());
        };
    }

    private BigDecimal safe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private record DateRange(LocalDate from, LocalDate to) {
    }
}
