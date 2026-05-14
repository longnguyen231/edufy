//package com.vn.edufy.application.controller.admin;
//
//import static org.assertj.core.api.Assertions.assertThat;
//import static org.mockito.ArgumentMatchers.any;
//import static org.mockito.Mockito.verify;
//import static org.mockito.Mockito.when;
//import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
//import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
//
//import com.fasterxml.jackson.databind.JsonNode;
//import com.fasterxml.jackson.databind.ObjectMapper;
//import com.vn.edufy.business.dto.admin.revenue.RevenueDistributionSliceDTO;
//import com.vn.edufy.business.dto.admin.revenue.RevenueFilterDTO;
//import com.vn.edufy.business.dto.admin.revenue.RevenueRangeDTO;
//import com.vn.edufy.business.dto.admin.revenue.RevenueSummaryDTO;
//import com.vn.edufy.business.service.admin.AdminRevenueService;
//import java.math.BigDecimal;
//import java.time.Instant;
//import java.util.List;
//import org.junit.jupiter.api.Test;
//import org.mockito.ArgumentCaptor;
//import org.springframework.beans.factory.annotation.Autowired;
//import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
//import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
//import org.springframework.boot.test.mock.mockito.MockBean;
//import org.springframework.test.web.servlet.MockMvc;
//import org.springframework.test.web.servlet.MvcResult;
//
//@WebMvcTest(controllers = AdminRevenueController.class)
//@AutoConfigureMockMvc(addFilters = false)
//class AdminRevenueControllerTest {
//
//    @Autowired
//    private MockMvc mockMvc;
//    @Autowired
//    private ObjectMapper objectMapper;
//
//    @MockBean
//    private AdminRevenueService adminRevenueService;
//
//    @Test
//    void getSummary_forwardsFilterAndReturnsPayload() throws Exception {
//        when(adminRevenueService.getSummary(any())).thenReturn(RevenueSummaryDTO.builder()
//                .generatedAt(Instant.now())
//                .distribution(List.of(RevenueDistributionSliceDTO.builder()
//                        .label("sessions")
//                        .amount(BigDecimal.TEN)
//                        .build()))
//                .build());
//
//        MvcResult result = mockMvc.perform(get("/v1/admin/revenues/summary")
//                        .param("range", "year"))
//                .andExpect(status().isOk())
//                .andReturn();
//
//        ArgumentCaptor<RevenueFilterDTO> captor = ArgumentCaptor.forClass(RevenueFilterDTO.class);
//        verify(adminRevenueService).getSummary(captor.capture());
//        assertThat(captor.getValue().getRange()).isEqualTo(RevenueRangeDTO.YEAR);
//
//        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsByteArray());
//        assertThat(root.has("data")).isTrue();
//    }
//}
