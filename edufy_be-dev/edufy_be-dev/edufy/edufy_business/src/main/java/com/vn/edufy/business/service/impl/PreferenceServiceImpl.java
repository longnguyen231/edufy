package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Subject;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.TutorSubject;
import com.vn.edufy.business.dto.common.UserPreferenceDTO;
import com.vn.edufy.business.mapper.SubjectMapper;
import com.vn.edufy.business.repository.StudentSubjectRepository;
import com.vn.edufy.business.repository.SubjectRepository;
import com.vn.edufy.business.repository.TutorSubjectRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.PreferenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PreferenceServiceImpl implements PreferenceService {

    private final StudentSubjectRepository studentSubjectRepository;
    private final UserRepository<Student> studentRepository;
    private final UserRepository<Tutor> tutorRepository;
    private final TutorSubjectRepository tutorSubjectRepository;
    private final SubjectRepository subjectRepository;
    private final StudentImporterComponent studentImporterComponent;
    private final TutorImporterComponent tutorImporterComponent;
    private final SubjectMapper subjectMapper;

    @Override
    public UserPreferenceDTO getStudentPreferences(String accountId) {
        Student student = studentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Student not found",
                    HttpStatus.NOT_FOUND
            );
        }
        var subjects = subjectRepository.getSubjectByIds(studentSubjectRepository.getSubjectIds(student.getId()));
        var subjectDtos = subjects.stream()
                .map(subjectMapper::from)
                .toList();
        return UserPreferenceDTO.builder()
                .subjects(subjectDtos)
                .build();
    }

    @Override
    public UserPreferenceDTO getTutorPreferences(String accountId) {
        Tutor tutor = tutorRepository.getUserByAccountId(accountId);
        if (tutor == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Tutor not found",
                    HttpStatus.NOT_FOUND
            );
        }
        List<TutorSubject> tutorSubjects = tutorSubjectRepository.getTutorSubjectsByTutorId(tutor.getId());
        if (tutorSubjects.isEmpty()) {
            return UserPreferenceDTO.builder()
                    .subjects(Collections.emptyList())
                    .build();
        }
        Set<String> subjectIds = tutorSubjects.stream()
                .map(TutorSubject::getSubjectId)
                .filter(id -> id != null && !id.isBlank())
                .collect(Collectors.toSet());
        List<Subject> subjects = subjectRepository.getSubjectByIds(subjectIds);
        return UserPreferenceDTO.builder()
                .subjects(subjects.stream().map(subjectMapper::from).toList())
                .build();
    }

    @Override
    public UserPreferenceDTO updateStudentPreferences(String accountId, List<String> subjectIds) {
        Student student = studentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Student not found",
                    HttpStatus.NOT_FOUND
            );
        }
        var subjects = fetchSubjectsOrThrow(subjectIds);
        studentSubjectRepository.replaceSubjects(student.getId(), subjectIds);
        studentImporterComponent.insert(student);
        var subjectDtos = subjects.stream()
                .map(subjectMapper::from)
                .toList();
        return UserPreferenceDTO.builder()
                .subjects(subjectDtos)
                .build();
    }

    @Override
    public UserPreferenceDTO updateTutorPreferences(String accountId, List<String> subjectIds) {
        Tutor tutor = tutorRepository.getUserByAccountId(accountId);
        if (tutor == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Tutor not found",
                    HttpStatus.NOT_FOUND
            );
        }
        var subjects = fetchSubjectsOrThrow(subjectIds);
        tutorSubjectRepository.replaceSubjects(tutor.getId(), subjectIds);
        tutorImporterComponent.insert(tutor);
        var subjectDtos = subjects.stream()
                .map(subjectMapper::from)
                .toList();
        return UserPreferenceDTO.builder()
                .subjects(subjectDtos)
                .build();
    }

    private List<Subject> fetchSubjectsOrThrow(List<String> subjectIds) {
        if (subjectIds == null || subjectIds.isEmpty()) return Collections.emptyList();

        var sanitizedIds = subjectIds.stream()
                .map(id -> id == null ? "" : id.trim())
                .peek(id -> {
                    if (id.isBlank()) {
                        throw new BusinessException(
                                HttpStatus.NOT_FOUND.value(),
                                "Môn học với ID " + id + " không tồn tại.",
                                HttpStatus.NOT_FOUND
                        );
                    }
                })
                .collect(Collectors.toCollection(LinkedHashSet::new));

        var subjects = subjectRepository.getSubjectByIds(sanitizedIds);
        if (subjects.size() != sanitizedIds.size()) {
            var foundIds = subjects.stream().map(Subject::getId).collect(Collectors.toSet());
            var missingIds = sanitizedIds.stream()
                    .filter(id -> !foundIds.contains(id))
                    .toList();
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Môn học với ID " + String.join(", ", missingIds) + " không tồn tại.",
                    HttpStatus.NOT_FOUND
            );
        }
        return subjects;
    }
}
