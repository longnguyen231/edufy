package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.StudentService;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.constant.StudentConstant;
import com.vn.edufy.common.util.UserUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;

@Slf4j
@Service
@RequiredArgsConstructor
public class StudentServiceImpl implements StudentService {

    private final UserRepository<Student> studentRepository;

    @Override
    public Student findStudentByAccountId(String accountId) {
        if(accountId.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Account Id invalid",
                    HttpStatus.BAD_REQUEST);
        }
        return studentRepository.getUserByAccountId(accountId);
    }

    @Override
    @Transactional
    public Student editStudent(String id, Student student) {
        Student existingStudent = studentRepository.getUserById(id)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(), "Student not found", HttpStatus.NOT_FOUND));
        ZoneId vietnamZone = ZoneId.of(DateTimeConstant.VIETNAM_ZONE);
        if (student.getDateOfBirth() != null) {
            LocalDate birthDate = student.getDateOfBirth()
                    .atZone(vietnamZone)
                    .toLocalDate();
            LocalDate today = LocalDate.now(vietnamZone);
            int age = Period.between(birthDate, today).getYears();

            if (age < StudentConstant.MIN_AGE || age > StudentConstant.MAX_AGE) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Student age must be between " + StudentConstant.MIN_AGE + " and " + StudentConstant.MAX_AGE,
                        HttpStatus.BAD_REQUEST
                );
            }
            existingStudent.setDateOfBirth(student.getDateOfBirth());
        }
        existingStudent.setFirstName(student.getFirstName());
        existingStudent.setLastName(student.getLastName());
        existingStudent.setPhone(student.getPhone());
        existingStudent.setAvatar(student.getAvatar());
        return studentRepository.save(existingStudent);
    }


    public String getAvatar() {
        String accountId = UserUtil.getCurrentUserId();
        Student student = studentRepository.getUserByAccountId(accountId);
        if(student == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), "Student not found", HttpStatus.NOT_FOUND);
        }
        return student.getAvatar();
    }
}
