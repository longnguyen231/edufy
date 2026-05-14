package com.vn.edufy.business.repository;

import java.util.List;
import java.util.Set;

public interface StudentSubjectRepository {
    Set<String> getSubjectIds(String studentId);
    void replaceSubjects(String studentId, List<String> subjectIds);
}
