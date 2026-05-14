//package com.vn.edufy.application.controller;
//
//import com.fasterxml.jackson.databind.ObjectMapper;
//import com.vn.common_core.response.BaseResponse;
//import com.vn.edufy.application.dto.request.admin.student.StudentStatusUpdateRequestDTO;
//import com.vn.edufy.application.dto.response.admin.student.AdminStudentDetailResponseDTO;
//import com.vn.edufy.application.dto.response.admin.student.AdminStudentSummaryResponseDTO;
//import com.vn.edufy.application.dto.response.common.PageResponse;
//import com.vn.edufy.application.mapper.AdminStudentReqResMapper;
//import com.vn.edufy.business.dto.student.admin.AdminStudentDetail;
//import com.vn.edufy.business.dto.student.admin.AdminStudentSearchCriteriaDTO;
//import com.vn.edufy.business.dto.student.admin.AdminStudentSummary;
//import com.vn.edufy.business.dto.student.admin.StudentAdminStatusDTO;
//import com.vn.edufy.business.dto.student.admin.StudentStatusUpdateCommandDTO;
//import com.vn.edufy.business.service.StudentManagementService;
//import org.junit.jupiter.api.BeforeEach;
//import org.junit.jupiter.api.Test;
//import org.mockito.ArgumentCaptor;
//import org.springframework.data.domain.Page;
//import org.springframework.data.domain.PageImpl;
//import org.springframework.data.domain.PageRequest;
//import org.springframework.http.MediaType;
//import org.springframework.test.web.servlet.MockMvc;
//import org.springframework.test.web.servlet.setup.MockMvcBuilders;
//
//import java.util.List;
//
//import static org.assertj.core.api.Assertions.assertThat;
//import static org.mockito.ArgumentMatchers.any;
//import static org.mockito.Mockito.mock;
//import static org.mockito.Mockito.verify;
//import static org.mockito.Mockito.when;
//import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
//import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
//import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
//
//class AdminStudentControllerTest {
//
//    private StudentManagementService studentManagementService;
//    private AdminStudentReqResMapper adminStudentReqResMapper;
//    private MockMvc mockMvc;
//    private ObjectMapper objectMapper;
//
//    @BeforeEach
//    void setup() {
//        studentManagementService = mock(StudentManagementService.class);
//        adminStudentReqResMapper = mock(AdminStudentReqResMapper.class);
//        mockMvc = MockMvcBuilders.standaloneSetup(new AdminStudentController(studentManagementService, adminStudentReqResMapper))
//                .setControllerAdvice()
//                .build();
//        objectMapper = new ObjectMapper();
//    }
//
//    @Test
//    void searchStudents_invokesServiceAndMapper() throws Exception {
//        Page<AdminStudentSummary> page = new PageImpl<>(List.of(mock(AdminStudentSummary.class)), PageRequest.of(0, 20), 1);
//        when(studentManagementService.search(any(AdminStudentSearchCriteriaDTO.class), any())).thenReturn(page);
//        when(adminStudentReqResMapper.toSummary(any())).thenReturn(new AdminStudentSummaryResponseDTO());
//
//        mockMvc.perform(get("/v1/admin/students"))
//                .andExpect(status().isOk());
//
//        verify(studentManagementService).search(any(AdminStudentSearchCriteriaDTO.class), any());
//        verify(adminStudentReqResMapper).toSummary(any());
//    }
//
//    @Test
//    void updateStatus_passesCommandToService() throws Exception {
//        StudentStatusUpdateRequestDTO request = new StudentStatusUpdateRequestDTO();
//        request.setStatus(StudentAdminStatusDTO.VERIFIED);
//        when(studentManagementService.updateStatus(any())).thenReturn(mock(AdminStudentDetail.class));
//        when(adminStudentReqResMapper.toDetail(any(AdminStudentDetail.class))).thenReturn(new AdminStudentDetailResponseDTO());
//
//        mockMvc.perform(patch("/v1/admin/students/{id}/status", "student-1")
//                        .contentType(MediaType.APPLICATION_JSON)
//                        .content(objectMapper.writeValueAsString(request)))
//                .andExpect(status().isOk());
//
//        ArgumentCaptor<StudentStatusUpdateCommandDTO> captor = ArgumentCaptor.forClass(StudentStatusUpdateCommandDTO.class);
//        verify(studentManagementService).updateStatus(captor.capture());
//        assertThat(captor.getValue().getStudentId()).isEqualTo("student-1");
//        assertThat(captor.getValue().getStatus()).isEqualTo(StudentAdminStatusDTO.VERIFIED);
//    }
//}
