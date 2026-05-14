package com.vn.edufy.application.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.vn.edufy.application.dto.request.tutor.TutorApplicationRequestDTO;
import com.vn.edufy.application.mapper.TutorReqResMapper;
import com.vn.edufy.application.validation.UniqueEmailValidator;
import com.vn.edufy.application.validation.UniquePhoneValidator;
import com.vn.edufy.business.domain.Admin;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.repository.TutorApplicationRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.TutorApplicationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorFactory;
import org.hibernate.validator.internal.engine.constraintvalidation.ConstraintValidatorFactoryImpl;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class TutorApplicationControllerTest {

    @Mock
    private TutorApplicationService tutorApplicationService;
    @Mock
    private TutorReqResMapper tutorReqResMapper;
    @Mock
    private UserRepository<Student> studentRepository;
    @Mock
    private UserRepository<Tutor> tutorRepository;
    @Mock
    private UserRepository<Admin> adminRepository;
    @Mock
    private TutorApplicationRepository tutorApplicationRepository;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;
    private LocalValidatorFactoryBean validatorFactory;

    @BeforeEach
    void setUp() {
        validatorFactory = buildValidatorFactory();
        mockMvc = MockMvcBuilders.standaloneSetup(
                        new TutorApplicationController(tutorApplicationService, tutorReqResMapper))
                .setValidator(validatorFactory)
                .build();
        objectMapper = new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    }

    @Test
    void apply_returnsSavedIdAndMessage() throws Exception {
        TutorApplicationRequestDTO request = new TutorApplicationRequestDTO();
        request.setFirstName("Minh");
        request.setLastName("Khoi");
        request.setDateOfBirth(LocalDate.now().minusYears(20));
        request.setGender("male");
        request.setEmail("student@example.com");
        request.setPhone("0912345678");
        request.setAddress("Hanoi");
        request.setStrength("math");
        request.setWeakness("physics");
        request.setExperience("2 years");
        request.setSubjectIds(List.of("subject-1"));

        when(studentRepository.getUserByUsername(anyString())).thenReturn(null);
        when(tutorRepository.getUserByUsername(anyString())).thenReturn(null);
        when(adminRepository.getUserByUsername(anyString())).thenReturn(null);
        when(tutorApplicationRepository.findByUsername(anyString())).thenReturn(Optional.empty());
        when(studentRepository.getUserByPhone(anyString())).thenReturn(Optional.empty());
        when(tutorRepository.getUserByPhone(anyString())).thenReturn(Optional.empty());
        when(tutorApplicationRepository.findByPhone(anyString())).thenReturn(Optional.empty());

        TutorApplication mapped = mock(TutorApplication.class);
        when(tutorReqResMapper.to(any())).thenReturn(mapped);
        when(tutorApplicationService.apply(mapped)).thenReturn(mapped);
        when(mapped.getId()).thenReturn("saved-id");

        mockMvc.perform(post("/v1/tutor-applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("saved-id"))
                .andExpect(jsonPath("$.message").value("Nộp hồ sơ thành công."));

        verify(tutorReqResMapper).to(any(TutorApplicationRequestDTO.class));
        verify(tutorApplicationService).apply(mapped);
    }

    private LocalValidatorFactoryBean buildValidatorFactory() {
        ConstraintValidatorFactory defaultFactory = new ConstraintValidatorFactoryImpl();
        LocalValidatorFactoryBean factoryBean = new LocalValidatorFactoryBean();
        factoryBean.setConstraintValidatorFactory(new ConstraintValidatorFactory() {
            @Override
            public <T extends ConstraintValidator<?, ?>> T getInstance(Class<T> key) {
                if (key == UniqueEmailValidator.class) {
                    return (T) new UniqueEmailValidator(studentRepository, tutorRepository, adminRepository, tutorApplicationRepository);
                }
                if (key == UniquePhoneValidator.class) {
                    return (T) new UniquePhoneValidator(studentRepository, tutorRepository, tutorApplicationRepository);
                }
                return defaultFactory.getInstance(key);
            }

            @Override
            public void releaseInstance(ConstraintValidator<?, ?> instance) {
                defaultFactory.releaseInstance(instance);
            }
        });
        factoryBean.afterPropertiesSet();
        return factoryBean;
    }
}
