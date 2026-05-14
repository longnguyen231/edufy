//package com.vn.edufy.business.service.impl;
//
//import com.vn.common_core.exception.BusinessException;
//import com.vn.edufy.business.domain.Student;
//import com.vn.edufy.business.dto.student.admin.AdminStudentDetail;
//import com.vn.edufy.business.dto.student.admin.AdminStudentSearchCriteriaDTO;
//import com.vn.edufy.business.dto.student.admin.AdminStudentSummary;
//import com.vn.edufy.business.dto.student.admin.StudentAdminStatusDTO;
//import com.vn.edufy.business.dto.student.admin.StudentProfileUpdateCommandDTO;
//import com.vn.edufy.business.dto.student.admin.StudentStatusUpdateCommandDTO;
//import com.vn.edufy.business.repository.StudentManagementRepository;
//import com.vn.edufy.business.repository.StudentMetricsRepository;
//import com.vn.edufy.business.repository.UserRepository;
//import org.junit.jupiter.api.BeforeEach;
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
//import java.math.BigDecimal;
//import java.sql.Date;
//import java.time.LocalDate;
//import java.util.List;
//import java.util.Optional;
//
//import static org.assertj.core.api.Assertions.assertThat;
//import static org.assertj.core.api.Assertions.assertThatThrownBy;
//import static org.mockito.ArgumentMatchers.any;
//import static org.mockito.Mockito.verify;
//import static org.mockito.Mockito.when;
//
//@ExtendWith(MockitoExtension.class)
//class StudentManagementServiceImplTest {
//
//    @Mock
//    private StudentManagementRepository studentManagementRepository;
//    @Mock
//    private StudentMetricsRepository studentMetricsRepository;
//    @Mock
//    private UserRepository<Student> studentUserRepository;
//
//    @InjectMocks
//    private StudentManagementServiceImpl service;
//
//    private Student student;
//    private static final Object[] DEFAULT_SESSION_ROW = {0L, 0L, 0L, 0L, 0L, Date.valueOf(LocalDate.now())};
//    private static final Object[] DEFAULT_AMOUNT_ROW = {BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO};
//
//    @BeforeEach
//    void setup() {
//        student = Student.builder()
//                .id("student-1")
//                .firstName("Alex")
//                .lastName("Nguyen")
//                .verified(false)
//                .build();
//    }
//
//    @Test
//    void search_returnsSummaries() {
//        Page<Student> page = new PageImpl<>(List.of(student), PageRequest.of(0, 20), 1);
//        when(studentManagementRepository.search(any(AdminStudentSearchCriteriaDTO.class), any())).thenReturn(page);
//
//        Page<AdminStudentSummary> result = service.search(AdminStudentSearchCriteriaDTO.builder().build(), PageRequest.of(0, 20));
//
//        assertThat(result.getContent()).hasSize(1);
//        assertThat(result.getContent().get(0).getStudent()).isEqualTo(student);
//    }
//
//    @Test
//    void getDetail_returnsMetrics() {
//        when(studentUserRepository.getUserById(student.getId())).thenReturn(Optional.of(student));
//        when(studentMetricsRepository.getSessionMetrics(student.getId())).thenReturn(new Object[]{5L, 3L, 2L, 1L, 1L, Date.valueOf(LocalDate.now())});
//        when(studentMetricsRepository.getAmountMetrics(student.getId())).thenReturn(new Object[]{BigDecimal.TEN, BigDecimal.ONE, BigDecimal.ONE});
//        when(studentMetricsRepository.getFavouriteCount(student.getId())).thenReturn(2L);
//
//        AdminStudentDetail detail = service.getDetail(student.getId());
//
//        assertThat(detail.getStudent()).isEqualTo(student);
//        assertThat(detail.getMetrics().getTotalSessions()).isEqualTo(5);
//        assertThat(detail.getMetrics().getFavouriteTutors()).isEqualTo(2);
//    }
//
//    @Test
//    void updateStatus_flipsVerification() {
//        when(studentUserRepository.getUserById(student.getId())).thenReturn(Optional.of(student));
//        stubDefaultMetrics();
//
//        service.updateStatus(StudentStatusUpdateCommandDTO.builder()
//                .studentId(student.getId())
//                .status(StudentAdminStatusDTO.VERIFIED)
//                .build());
//
//        ArgumentCaptor<Student> captor = ArgumentCaptor.forClass(Student.class);
//        verify(studentUserRepository).save(captor.capture());
//        assertThat(captor.getValue().isVerified()).isTrue();
//    }
//
//    @Test
//    void updateProfile_updatesFields() {
//        when(studentUserRepository.getUserById(student.getId())).thenReturn(Optional.of(student));
//        stubDefaultMetrics();
//
//        service.updateProfile(StudentProfileUpdateCommandDTO.builder()
//                .studentId(student.getId())
//                .firstName("Bao")
//                .verified(true)
//                .build());
//
//        ArgumentCaptor<Student> captor = ArgumentCaptor.forClass(Student.class);
//        verify(studentUserRepository).save(captor.capture());
//        assertThat(captor.getValue().getFirstName()).isEqualTo("Bao");
//        assertThat(captor.getValue().isVerified()).isTrue();
//    }
//
//    @Test
//    void updateStatus_missingStatus_throws() {
//        when(studentUserRepository.getUserById("student-1")).thenReturn(Optional.of(student));
//
//        assertThatThrownBy(() -> service.updateStatus(StudentStatusUpdateCommandDTO.builder()
//                .studentId("student-1")
//                .build()))
//                .isInstanceOf(BusinessException.class);
//    }
//
//    private void stubDefaultMetrics() {
//        when(studentMetricsRepository.getSessionMetrics(student.getId())).thenReturn(DEFAULT_SESSION_ROW);
//        when(studentMetricsRepository.getAmountMetrics(student.getId())).thenReturn(DEFAULT_AMOUNT_ROW);
//        when(studentMetricsRepository.getFavouriteCount(student.getId())).thenReturn(0L);
//    }
//}
