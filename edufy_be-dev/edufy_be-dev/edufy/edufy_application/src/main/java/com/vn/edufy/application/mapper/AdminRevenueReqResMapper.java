package com.vn.edufy.application.mapper;

import com.vn.edufy.business.dto.admin.revenue.*;
import com.vn.edufy.business.dto.admin.revenue.RevenueExportRequestDTO;
import org.mapstruct.Mapper;

import java.time.LocalDate;

@Mapper(componentModel = "spring")
public interface AdminRevenueReqResMapper {

    default RevenueFilterDTO toFilter(String range, LocalDate from, LocalDate to) {
        return RevenueFilterDTO.builder()
                .range(RevenueRangeDTO.fromString(range))
                .from(from)
                .to(to)
                .build();
    }

    default RevenueTimeSeriesFilterDTO toTimeSeriesFilter(String range, LocalDate from, LocalDate to, String groupBy) {
        return RevenueTimeSeriesFilterDTO.builder()
                .range(RevenueRangeDTO.fromString(range))
                .from(from)
                .to(to)
                .groupBy(RevenueGroupByDTO.fromString(groupBy, null))
                .build();
    }

    default RevenueComparisonFilterDTO toComparisonFilter(String range, LocalDate from, LocalDate to, String groupBy, String compareTo) {
        return RevenueComparisonFilterDTO.builder()
                .range(RevenueRangeDTO.fromString(range))
                .from(from)
                .to(to)
                .groupBy(RevenueGroupByDTO.fromString(groupBy, null))
                .compareTo(RevenueCompareToDTO.fromString(compareTo, RevenueCompareToDTO.PREVIOUS_PERIOD))
                .build();
    }

    default RevenueTableCriteriaDTO toTableCriteria(int page,
                                                    int size,
                                                    String sort,
                                                    String keyword,
                                                    String range,
                                                    LocalDate from,
                                                    LocalDate to) {
        return RevenueTableCriteriaDTO.builder()
                .page(page)
                .size(size)
                .sort(sort)
                .keyword(keyword)
                .range(RevenueRangeDTO.fromString(range))
                .from(from)
                .to(to)
                .build();
    }

    default RevenueExportRequestDTO toExportRequest(String type,
                                                    String sort,
                                                    String keyword,
                                                    String range,
                                                    LocalDate from,
                                                    LocalDate to) {
        return RevenueExportRequestDTO.builder()
                .type(type)
                .criteria(RevenueTableCriteriaDTO.builder()
                        .page(0)
                        .size(1000)
                        .sort(sort)
                        .keyword(keyword)
                        .range(RevenueRangeDTO.fromString(range))
                        .from(from)
                        .to(to)
                        .build())
                .build();
    }
}
