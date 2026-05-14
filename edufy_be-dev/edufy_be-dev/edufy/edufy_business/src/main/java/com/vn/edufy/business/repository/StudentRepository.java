package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Student;

import java.util.List;
import java.util.Set;

public interface StudentRepository {
    boolean isUserExist(String accountId);
    List<Student> getStudentByIds(Set<String> studentIds);
}
