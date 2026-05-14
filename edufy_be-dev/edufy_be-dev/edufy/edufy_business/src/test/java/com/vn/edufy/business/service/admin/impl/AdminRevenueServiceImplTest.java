//package com.vn.edufy.business.service.admin.impl;
//
//import static org.assertj.core.api.Assertions.assertThat;
//import static org.mockito.ArgumentMatchers.any;
//import static org.mockito.Mockito.verify;
//import static org.mockito.Mockito.when;
//
//import com.vn.edufy.business.dto.admin.revenue.RevenueDistributionSliceDTO;
//import com.vn.edufy.business.dto.admin.revenue.RevenueExportRequestDTO;
//import com.vn.edufy.business.dto.admin.revenue.RevenueFilterDTO;
//import com.vn.edufy.business.dto.admin.revenue.RevenueRangeDTO;
//import com.vn.edufy.business.dto.admin.revenue.RevenueSummaryDTO;
//import com.vn.edufy.business.dto.admin.revenue.RevenueTableCriteriaDTO;
//import com.vn.edufy.business.dto.admin.revenue.RevenueTotalsDTO;
//import com.vn.edufy.business.dto.admin.revenue.StudentRevenueRowDTO;
//import com.vn.edufy.business.port.ExcelExportPort;
//import com.vn.edufy.business.repository.admin.AdminRevenueReadRepository;
//import java.math.BigDecimal;
//import java.time.LocalDate;
//import java.util.List;
//import org.junit.jupiter.api.Test;
//import org.junit.jupiter.api.extension.ExtendWith;
//import org.mockito.ArgumentCaptor;
//import org.mockito.InjectMocks;
//import org.mockito.Mock;
//import org.mockito.junit.jupiter.MockitoExtension;
//import org.springframework.data.domain.Page;
//import org.springframework.data.domain.PageImpl;
//import org.springframework.data.domain.PageRequest;
//
//@ExtendWith(MockitoExtension.class)
//class AdminRevenueServiceImplTest {
//
//    @Mock
//    private AdminRevenueReadRepository revenueReadRepository;
//    @Mock
//    private ExcelExportPort excelExportPort;
//
//    @InjectMocks
//    private AdminRevenueServiceImpl service;
//
//    @Test
//    void getSummary_sortsDistributionAndBuildsPeriods() {
//        when(revenueReadRepository.computeTotals(any(), any())).thenReturn(
//                RevenueTotalsDTO.builder()
//                        .sessionRevenue(BigDecimal.TEN)
//                        .subscriptionRevenue(BigDecimal.ONE)
//                        .orderCount(2L)
//                        .transactionCount(3L)
//                        .build()
//        );
//        when(revenueReadRepository.buildDistribution(any(), any())).thenReturn(List.of(
//                RevenueDistributionSliceDTO.builder().label("subscriptions").amount(BigDecimal.ONE).build(),
//                RevenueDistributionSliceDTO.builder().label("sessions").amount(new BigDecimal("20")).build()
//        ));
//
//        RevenueSummaryDTO summary = service.getSummary(RevenueFilterDTO.builder()
//                .range(RevenueRangeDTO.MONTH)
//                .from(LocalDate.now().minusDays(5))
//                .to(LocalDate.now())
//                .build());
//
//        assertThat(summary.getPeriods()).hasSize(4);
//        assertThat(summary.getDistribution()).isNotEmpty();
//        assertThat(summary.getDistribution().get(0).getLabel()).isEqualTo("sessions");
//        assertThat(summary.getGeneratedAt()).isNotNull();
//    }
//
//    @Test
//    void export_students_usesRepositoryAndExcelPort() {
//        Page<StudentRevenueRowDTO> rows = new PageImpl<>(List.of(
//                StudentRevenueRowDTO.builder()
//                        .studentId("s1")
//                        .studentName("Student One")
//                        .netRevenue(new BigDecimal("100"))
//                        .totalRevenue(new BigDecimal("120"))
//                        .refundedAmount(new BigDecimal("20"))
//                        .sessionCount(2)
//                        .build()
//        ));
//        when(revenueReadRepository.listStudentRevenues(any(), any())).thenReturn(rows);
//        when(excelExportPort.exportRevenueReport(any())).thenReturn(new byte[]{1, 2, 3});
//
//        byte[] bytes = service.export(RevenueExportRequestDTO.builder()
//                .type("students")
//                .criteria(RevenueTableCriteriaDTO.builder().build())
//                .build());
//
//        assertThat(bytes).containsExactly(1, 2, 3);
//        ArgumentCaptor<PageRequest> pageableCaptor = ArgumentCaptor.forClass(PageRequest.class);
//        verify(revenueReadRepository).listStudentRevenues(any(), pageableCaptor.capture());
//        assertThat(pageableCaptor.getValue().getPageSize()).isEqualTo(1000);
//        verify(excelExportPort).exportRevenueReport(any());
//    }
//}
