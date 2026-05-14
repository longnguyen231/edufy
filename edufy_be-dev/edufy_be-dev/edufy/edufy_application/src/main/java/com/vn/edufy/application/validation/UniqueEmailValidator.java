package com.vn.edufy.application.validation;

import com.vn.edufy.business.domain.Admin;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.TutorApplicationRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.common.util.EmailUtil;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class UniqueEmailValidator implements ConstraintValidator<UniqueEmail, String> {

    private final UserRepository<Student> studentRepository;
    private final UserRepository<Tutor> tutorRepository;
    private final UserRepository<Admin> adminRepository;
    private final TutorApplicationRepository tutorApplicationRepository;

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return true;
        }
        String normalizedEmail = value.trim().toLowerCase();
        String username = EmailUtil.getUsernameFromEmail(normalizedEmail);
        if (username == null || username.isBlank()) {
            return true;
        }
        if (studentRepository.getUserByUsername(username) != null) {
            return false;
        }
        boolean tutorExists = tutorRepository.getUserByUsername(username) != null
                || tutorApplicationRepository.findByUsername(username).isPresent();
        if (tutorExists) {
            return false;
        }
        return adminRepository.getUserByUsername(username) == null;
    }
}
