package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.business.domain.TutorSubject;

import java.util.List;
import java.util.Set;

public interface TutorSubjectRepository {
    List<TutorSubject> getTutorSubjectsByTutorIds(Set<String> ids);
    List<TutorSubject> getTutorSubjectsByTutorId(String tutorId);
    TutorSubject save(TutorSubject tutorSubject);
    void assignSubjectsToTutorFromApplication(String tutorId, TutorApplication app);
    void replaceSubjects(String tutorId, List<String> subjectIds);
}
