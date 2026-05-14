package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.repository.SubjectRepository;
import com.vn.edufy.business.repository.TutorApplicationRepository;
import com.vn.edufy.common.enums.tutor.ApplicationStatus;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.util.EmailUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class TutorApplicationServiceImplTest {

    @Mock
    private TutorApplicationRepository repository;
    @Mock
    private SubjectRepository subjectRepository;

    @InjectMocks
    private TutorApplicationServiceImpl service;

    private TutorApplication newApplication;

    @BeforeEach
    void setUp() {
        newApplication = new TutorApplication();
        newApplication.setId("new-app");
        newApplication.setFirstName("First");
        newApplication.setLastName("Last");
        newApplication.setDateOfBirth(LocalDate.now().minusYears(25));
        newApplication.setGender("male");
        newApplication.setEmail("email@example.com");
        newApplication.setPhone("0123456789");
        newApplication.setAddress("address");
        newApplication.setStrength("strength");
        newApplication.setWeakness("weakness");
        newApplication.setExperience("experience");
        newApplication.setCertificate("cert");
        newApplication.setSubjectIds(List.of("subject-1"));
    }

    @Test
    void apply_validatesUniquenessAndPersistsWithPendingStatus() {
        lenient().when(repository.findByUsername(EmailUtil.getUsernameFromEmail(newApplication.getEmail()))).thenReturn(Optional.empty());
        lenient().when(repository.findByPhone(newApplication.getPhone())).thenReturn(Optional.empty());
        when(repository.findRejectedByUsername(EmailUtil.getUsernameFromEmail(newApplication.getEmail()))).thenReturn(Optional.empty());
        when(repository.findRejectedByPhone(newApplication.getPhone())).thenReturn(Optional.empty());
        when(subjectRepository.findById("subject-1")).thenReturn(Optional.of(Subject.builder().id("subject-1").build()));

        TutorApplication result = service.apply(newApplication);

        verify(subjectRepository).findById("subject-1");
        verify(repository).save(newApplication);
        assertThat(result).isSameAs(newApplication);
        assertThat(newApplication.getStatus()).isEqualTo(ApplicationStatus.PENDING);
    }

    @Test
    void apply_throwsWhenResubmittedWithinOneMinute() {
        TutorApplication last = new TutorApplication();
        last.setId("last-app");
        last.setFirstName("Prev");
        last.setLastName("User");
        last.setDateOfBirth(LocalDate.now().minusYears(30));
        last.setGender("male");
        last.setEmail("email@example.com");
        last.setPhone("0999999999");
        last.setAddress("addr");
        last.setStrength("s");
        last.setWeakness("w");
        last.setExperience("exp");
        last.setCertificate("cert");
        last.setSubmittedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID).minusSeconds(20));
        lenient().when(repository.findByUsername(EmailUtil.getUsernameFromEmail(newApplication.getEmail()))).thenReturn(Optional.of(last));

        assertThrows(BusinessException.class, () -> service.apply(newApplication));
        verify(repository, never()).save(any());
    }

    @Test
    void apply_invokesValidateBeforeSubmitWhenEligibleToResubmit() {
        TutorApplication last = spy(new TutorApplication());
        last.setId("last-app");
        last.setFirstName("Prev");
        last.setLastName("User");
        last.setDateOfBirth(LocalDate.now().minusYears(30));
        last.setGender("male");
        last.setEmail("email@example.com");
        last.setPhone("0999999999");
        last.setAddress("addr");
        last.setStrength("s");
        last.setWeakness("w");
        last.setExperience("exp");
        last.setCertificate("cert");
        last.setSubmittedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID).minusMinutes(2));
        last.setStatus(ApplicationStatus.REJECTED);
        last.setLastRejectedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID).minusDays(8));
        lenient().when(repository.findByUsername(EmailUtil.getUsernameFromEmail(newApplication.getEmail()))).thenReturn(Optional.empty());
        lenient().when(repository.findByPhone(newApplication.getPhone())).thenReturn(Optional.empty());
        when(repository.findRejectedByUsername(EmailUtil.getUsernameFromEmail(newApplication.getEmail()))).thenReturn(Optional.of(last));
        when(subjectRepository.findById(any())).thenReturn(Optional.of(Subject.builder().id("subject-1").build()));

        service.apply(newApplication);

        verify(last).validateBeforeSubmit(any(LocalDateTime.class));
        verify(repository).save(newApplication);
    }

    @Test
    void apply_throwsWhenSubjectDoesNotExist() {
        lenient().when(repository.findByUsername(EmailUtil.getUsernameFromEmail(newApplication.getEmail()))).thenReturn(Optional.empty());
        lenient().when(repository.findByPhone(newApplication.getPhone())).thenReturn(Optional.empty());
        when(repository.findRejectedByUsername(EmailUtil.getUsernameFromEmail(newApplication.getEmail()))).thenReturn(Optional.empty());
        when(repository.findRejectedByPhone(newApplication.getPhone())).thenReturn(Optional.empty());
        when(subjectRepository.findById(eq("subject-1"))).thenReturn(Optional.empty());

        assertThrows(BusinessException.class, () -> service.apply(newApplication));
        verify(repository, never()).save(any());
    }
}
