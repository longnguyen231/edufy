package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Student;

public interface StudentService {
    Student findStudentByAccountId(String accountId);
    Student editStudent(String id, Student student);
    String getAvatar();
}
