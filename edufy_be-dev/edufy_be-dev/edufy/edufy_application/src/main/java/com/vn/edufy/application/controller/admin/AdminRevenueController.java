package com.vn.edufy.application.controller.admin;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.mapper.AdminRevenueReqResMapper;
import com.vn.edufy.business.dto.admin.revenue.*;
import com.vn.edufy.business.service.admin.AdminRevenueService;
import com.vn.edufy.common.constant.DateTimeConstant;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@RestController
@RequestMapping("/v1/admin/revenues")
@RequiredArgsConstructor
@PreAuthorize("hasRole('FINANCE') or hasRole('ADMIN')")
public class AdminRevenueController {

    private final AdminRevenueService adminRevenueService;
    private final AdminRevenueReqResMapper adminRevenueReqResMapper;

    @GetMapping("/summary")
    public BaseResponse<RevenueSummaryDTO> getSummary(
            @RequestParam(value = "range", required = false) String range,
            @RequestParam(value = "from", required = false) java.time.LocalDate from,
            @RequestParam(value = "to", required = false) java.time.LocalDate to
    ) {
        RevenueFilterDTO filter = adminRevenueReqResMapper.toFilter(range, from, to);
        return BaseResponse.success(adminRevenueService.getSummary(filter));
    }

    @GetMapping("/chart")
    public BaseResponse<RevenueChartDTO> getChart(
            @RequestParam(value = "range", required = false) String range,
            @RequestParam(value = "from", required = false) java.time.LocalDate from,
            @RequestParam(value = "to", required = false) java.time.LocalDate to
    ) {
        RevenueFilterDTO filter = adminRevenueReqResMapper.toFilter(range, from, to);
        return BaseResponse.success(adminRevenueService.getChart(filter));
    }

    @GetMapping("/timeseries")
    public BaseResponse<RevenueTimeSeriesResponseDTO> getTimeSeries(
            @RequestParam(value = "range", required = false) String range,
            @RequestParam(value = "from", required = false) java.time.LocalDate from,
            @RequestParam(value = "to", required = false) java.time.LocalDate to,
            @RequestParam(value = "groupBy", required = false) String groupBy
    ) {
        RevenueTimeSeriesFilterDTO filter = adminRevenueReqResMapper.toTimeSeriesFilter(range, from, to, groupBy);
        return BaseResponse.success(adminRevenueService.getTimeSeries(filter));
    }

    @GetMapping("/comparison")
    public BaseResponse<RevenueComparisonResponseDTO> getComparison(
            @RequestParam(value = "range", required = false) String range,
            @RequestParam(value = "from", required = false) java.time.LocalDate from,
            @RequestParam(value = "to", required = false) java.time.LocalDate to,
            @RequestParam(value = "groupBy", required = false) String groupBy,
            @RequestParam(value = "compareTo", required = false) String compareTo
    ) {
        RevenueComparisonFilterDTO filter = adminRevenueReqResMapper.toComparisonFilter(range, from, to, groupBy, compareTo);
        return BaseResponse.success(adminRevenueService.getComparison(filter));
    }

    @GetMapping("/students")
    public BaseResponse<?> listStudents(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", required = false) String sort,
            @RequestParam(value = "q", required = false) String keyword,
            @RequestParam(value = "range", required = false) String range,
            @RequestParam(value = "from", required = false) java.time.LocalDate from,
            @RequestParam(value = "to", required = false) java.time.LocalDate to
    ) {
        RevenueTableCriteriaDTO criteria = adminRevenueReqResMapper.toTableCriteria(page, size, sort, keyword, range, from, to);
        return BaseResponse.success(adminRevenueService.listStudentRevenues(criteria));
    }

    @GetMapping("/tutors")
    public BaseResponse<?> listTutors(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", required = false) String sort,
            @RequestParam(value = "q", required = false) String keyword,
            @RequestParam(value = "range", required = false) String range,
            @RequestParam(value = "from", required = false) java.time.LocalDate from,
            @RequestParam(value = "to", required = false) java.time.LocalDate to
    ) {
        RevenueTableCriteriaDTO criteria = adminRevenueReqResMapper.toTableCriteria(page, size, sort, keyword, range, from, to);
        return BaseResponse.success(adminRevenueService.listTutorRevenues(criteria));
    }

    @GetMapping("/packages")
    public BaseResponse<?> listPackages(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", required = false) String sort,
            @RequestParam(value = "q", required = false) String keyword,
            @RequestParam(value = "range", required = false) String range,
            @RequestParam(value = "from", required = false) java.time.LocalDate from,
            @RequestParam(value = "to", required = false) java.time.LocalDate to
    ) {
        RevenueTableCriteriaDTO criteria = adminRevenueReqResMapper.toTableCriteria(page, size, sort, keyword, range, from, to);
        return BaseResponse.success(adminRevenueService.listPackageRevenues(criteria));
    }

    @GetMapping("/sessions")
    public BaseResponse<?> listSessions(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "sort", required = false) String sort,
            @RequestParam(value = "q", required = false) String keyword,
            @RequestParam(value = "range", required = false) String range,
            @RequestParam(value = "from", required = false) java.time.LocalDate from,
            @RequestParam(value = "to", required = false) java.time.LocalDate to
    ) {
        RevenueTableCriteriaDTO criteria = adminRevenueReqResMapper.toTableCriteria(page, size, sort, keyword, range, from, to);
        return BaseResponse.success(adminRevenueService.listSessionRevenues(criteria));
    }

    @GetMapping("/export")
    public org.springframework.http.ResponseEntity<byte[]> export(
            @RequestParam("type") String type,
            @RequestParam(value = "sort", required = false) String sort,
            @RequestParam(value = "q", required = false) String keyword,
            @RequestParam(value = "range", required = false) String range,
            @RequestParam(value = "from", required = false) java.time.LocalDate from,
            @RequestParam(value = "to", required = false) java.time.LocalDate to
    ) {
        var exportRequest = adminRevenueReqResMapper.toExportRequest(type, sort, keyword, range, from, to);
        byte[] file = adminRevenueService.export(exportRequest);
        String filename = "revenue_" + LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
                .format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".xlsx";
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(org.springframework.http.MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(file);
    }
}
