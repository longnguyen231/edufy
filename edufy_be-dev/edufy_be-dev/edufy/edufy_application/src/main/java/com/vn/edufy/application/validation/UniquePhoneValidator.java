package com.vn.edufy.application.validation;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.TutorApplicationRepository;
import com.vn.edufy.business.repository.UserRepository;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class UniquePhoneValidator implements ConstraintValidator<UniquePhone, String> {

    private final UserRepository<Student> studentRepository;
    private final UserRepository<Tutor> tutorRepository;
    private final TutorApplicationRepository tutorApplicationRepository;

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return true;
        }
        String normalizedPhone = value.trim();
        if (normalizedPhone.isBlank()) {
            return true;
        }
        boolean studentExists = studentRepository.getUserByPhone(normalizedPhone).isPresent();
        if (studentExists) {
            return false;
        }
        boolean tutorExists = tutorRepository.getUserByPhone(normalizedPhone).isPresent()
                || tutorApplicationRepository.findByPhone(normalizedPhone).isPresent();
        return !tutorExists;
    }
}
