//package com.vn.edufy.business.service.impl;
//
//import com.vn.common_core.exception.BusinessException;
//import com.vn.edufy.business.domain.Grade;
//import com.vn.edufy.business.domain.Subject;
//import com.vn.edufy.business.repository.GradeRepository;
//import com.vn.edufy.business.repository.SubjectRepository;
//import org.junit.jupiter.api.BeforeEach;
//import org.junit.jupiter.api.Nested;
//import org.junit.jupiter.api.Test;
//import org.junit.jupiter.api.extension.ExtendWith;
//import org.mockito.InOrder;
//import org.mockito.InjectMocks;
//import org.mockito.Mock;
//import org.mockito.Mockito;
//import org.mockito.junit.jupiter.MockitoExtension;
//
//import java.util.ArrayList;
//import java.util.Collections;
//import java.util.List;
//import java.util.Optional;
//
//import static org.junit.jupiter.api.Assertions.*;
//import static org.mockito.ArgumentMatchers.any;
//import static org.mockito.ArgumentMatchers.eq;
//import static org.mockito.Mockito.*;
//
//@ExtendWith(MockitoExtension.class)
//class SubjectServiceImplTest {
//
//    @Mock
//    private SubjectRepository subjectRepository;
//    @Mock
//    private GradeRepository gradeRepository;
//
//    @InjectMocks
//    private SubjectServiceImpl subjectService;
//
//    private Grade existingGrade;
//
//    @BeforeEach
//    void setUp() {
//        existingGrade = Grade.builder()
//                .id("grade-1")
//                .name("Grade 1")
//                .build();
//    }
//
//    private Subject subject(String id, String name, String gradeId) {
//        return Subject.builder()
//                .id(id)
//                .name(name)
//                .title(name + " title")
//                .gradeId(gradeId)
//                .build();
//    }
//
//    @Nested
//    class CreateSubjectTests {
//
//        @Test
//        void createSubject_savesSubjectWhenGradeExists() {
//            Subject payload = subject("sub-1", "Math", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            Subject saved = subjectService.createSubject(payload);
//
//            assertSame(payload, saved);
//        }
//
//        @Test
//        void createSubject_returnsRepositoryResponse() {
//            Subject payload = subject("sub-2", "Physics", existingGrade.getId());
//            Subject repositoryCopy = subject("persisted-sub-2", "Physics", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(repositoryCopy);
//
//            Subject saved = subjectService.createSubject(payload);
//
//            assertEquals(repositoryCopy.getId(), saved.getId());
//        }
//
//        @Test
//        void createSubject_passesExactSubjectToRepository() {
//            Subject payload = subject("sub-3", "Chemistry", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            subjectService.createSubject(payload);
//
//            verify(subjectRepository).save(payload);
//        }
//
//        @Test
//        void createSubject_invokesGradeLookupWithSubjectGradeId() {
//            Subject payload = subject("sub-4", "Biology", "grade-x");
//            when(gradeRepository.getGradeById("grade-x")).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            subjectService.createSubject(payload);
//
//            verify(gradeRepository).getGradeById("grade-x");
//        }
//
//        @Test
//        void createSubject_invokesSaveExactlyOnce() {
//            Subject payload = subject("sub-5", "Music", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            subjectService.createSubject(payload);
//
//            verify(subjectRepository, times(1)).save(payload);
//        }
//
//        @Test
//        void createSubject_throwsWhenGradeMissing() {
//            Subject payload = subject("sub-6", "History", "grade-missing");
//            when(gradeRepository.getGradeById("grade-missing")).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> subjectService.createSubject(payload));
//        }
//
//        @Test
//        void createSubject_doesNotSaveWhenGradeMissing() {
//            Subject payload = subject("sub-7", "Civics", "grade-missing");
//            when(gradeRepository.getGradeById("grade-missing")).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> subjectService.createSubject(payload));
//            verify(subjectRepository, never()).save(any());
//        }
//
//        @Test
//        void createSubject_supportsNullTitle() {
//            Subject payload = subject("sub-8", "Drama", existingGrade.getId());
//            payload.setTitle(null);
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            Subject saved = subjectService.createSubject(payload);
//
//            assertNull(saved.getTitle());
//        }
//
//        @Test
//        void createSubject_supportsBlankName() {
//            Subject payload = subject("sub-9", "", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            Subject saved = subjectService.createSubject(payload);
//
//            assertEquals("", saved.getName());
//        }
//
//        @Test
//        void createSubject_supportsExistingSubjectId() {
//            Subject payload = subject("existing-id", "Philosophy", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            Subject saved = subjectService.createSubject(payload);
//
//            assertEquals("existing-id", saved.getId());
//        }
//
//        @Test
//        void createSubject_supportsMultipleGradesSequentially() {
//            Subject payloadOne = subject("math", "Math", "grade-a");
//            Subject payloadTwo = subject("geo", "Geometry", "grade-b");
//            when(gradeRepository.getGradeById("grade-a")).thenReturn(Optional.of(existingGrade));
//            when(gradeRepository.getGradeById("grade-b")).thenReturn(Optional.of(existingGrade))
//                    .thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payloadOne)).thenReturn(payloadOne);
//            when(subjectRepository.save(payloadTwo)).thenReturn(payloadTwo);
//
//            subjectService.createSubject(payloadOne);
//            subjectService.createSubject(payloadTwo);
//
//            verify(gradeRepository).getGradeById("grade-a");
//            verify(gradeRepository).getGradeById("grade-b");
//        }
//
//        @Test
//        void createSubject_propagatesGradeRepositoryErrors() {
//            Subject payload = subject("sub-10", "Economics", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenThrow(new RuntimeException("db"));
//
//            assertThrows(RuntimeException.class, () -> subjectService.createSubject(payload));
//        }
//
//        @Test
//        void createSubject_propagatesSubjectRepositoryErrors() {
//            Subject payload = subject("sub-11", "Computer", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenThrow(new RuntimeException("save"));
//
//            assertThrows(RuntimeException.class, () -> subjectService.createSubject(payload));
//        }
//
//        @Test
//        void createSubject_acceptsLongNames() {
//            String longName = "L".repeat(256);
//            Subject payload = subject("sub-12", longName, existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            Subject saved = subjectService.createSubject(payload);
//
//            assertEquals(longName, saved.getName());
//        }
//
//        @Test
//        void createSubject_acceptsNamesWithSpaces() {
//            Subject payload = subject("sub-13", "Advanced Math", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            Subject saved = subjectService.createSubject(payload);
//
//            assertEquals("Advanced Math", saved.getName());
//        }
//
//        @Test
//        void createSubject_handlesMixedCaseGradeIds() {
//            Subject payload = subject("sub-14", "Geography", "GrAdE-Case");
//            when(gradeRepository.getGradeById("GrAdE-Case")).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            subjectService.createSubject(payload);
//
//            verify(gradeRepository).getGradeById("GrAdE-Case");
//        }
//
//        @Test
//        void createSubject_throwsWhenGradeIdIsNull() {
//            Subject payload = subject("sub-15", "Unknown", null);
//            when(gradeRepository.getGradeById(null)).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> subjectService.createSubject(payload));
//        }
//
//        @Test
//        void createSubject_performsGradeLookupBeforeSave() {
//            Subject payload = subject("sub-16", "Astronomy", existingGrade.getId());
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            subjectService.createSubject(payload);
//
//            InOrder order = Mockito.inOrder(gradeRepository, subjectRepository);
//            order.verify(gradeRepository).getGradeById(existingGrade.getId());
//            order.verify(subjectRepository).save(payload);
//        }
//
//        @Test
//        void createSubject_preservesProvidedTitle() {
//            Subject payload = subject("sub-17", "Law", existingGrade.getId());
//            payload.setTitle("Custom Title");
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            Subject saved = subjectService.createSubject(payload);
//
//            assertEquals("Custom Title", saved.getTitle());
//        }
//
//        @Test
//        void createSubject_canPersistSubjectWithMinimalFields() {
//            Subject payload = Subject.builder()
//                    .gradeId(existingGrade.getId())
//                    .build();
//            when(gradeRepository.getGradeById(existingGrade.getId())).thenReturn(Optional.of(existingGrade));
//            when(subjectRepository.save(payload)).thenReturn(payload);
//
//            Subject saved = subjectService.createSubject(payload);
//
//            assertNull(saved.getName());
//        }
//
//    }
//
//    @Nested
//    class GetAllSubjectsTests {
//
//        @Test
//        void getAllSubjects_returnsSubjectsFromRepository() {
//            List<Subject> repoList = List.of(subject("s1", "Math", "g1"));
//            when(subjectRepository.findAll()).thenReturn(repoList);
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertEquals(repoList, result);
//        }
//
//        @Test
//        void getAllSubjects_returnsEmptyListWhenRepositoryEmpty() {
//            when(subjectRepository.findAll()).thenReturn(Collections.emptyList());
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertTrue(result.isEmpty());
//        }
//
//        @Test
//        void getAllSubjects_preservesOrdering() {
//            List<Subject> repoList = List.of(
//                    subject("s1", "Math", "g1"),
//                    subject("s2", "Science", "g2"),
//                    subject("s3", "Art", "g3")
//            );
//            when(subjectRepository.findAll()).thenReturn(repoList);
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertIterableEquals(repoList, result);
//        }
//
//        @Test
//        void getAllSubjects_includesNullEntries() {
//            List<Subject> repoList = new ArrayList<>();
//            repoList.add(null);
//            when(subjectRepository.findAll()).thenReturn(repoList);
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertNull(result.get(0));
//        }
//
//        @Test
//        void getAllSubjects_supportsDifferentGrades() {
//            List<Subject> repoList = List.of(
//                    subject("s1", "Math", "g1"),
//                    subject("s2", "Math", "g2")
//            );
//            when(subjectRepository.findAll()).thenReturn(repoList);
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertEquals("g2", result.get(1).getGradeId());
//        }
//
//        @Test
//        void getAllSubjects_supportsLargeDataset() {
//            List<Subject> repoList = new ArrayList<>();
//            for (int i = 0; i < 100; i++) {
//                repoList.add(subject("s" + i, "Name" + i, "g" + i));
//            }
//            when(subjectRepository.findAll()).thenReturn(repoList);
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertEquals(100, result.size());
//        }
//
//        @Test
//        void getAllSubjects_supportsDuplicateNames() {
//            List<Subject> repoList = List.of(
//                    subject("s1", "Math", "g1"),
//                    subject("s2", "Math", "g2")
//            );
//            when(subjectRepository.findAll()).thenReturn(repoList);
//
//            assertEquals("Math", subjectService.getAllSubjects().get(1).getName());
//        }
//
//        @Test
//        void getAllSubjects_supportsDuplicateIds() {
//            Subject duplicate = subject("dup", "Math", "g1");
//            List<Subject> repoList = List.of(duplicate, duplicate);
//            when(subjectRepository.findAll()).thenReturn(repoList);
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertEquals(2, result.size());
//        }
//
//        @Test
//        void getAllSubjects_allowsNullTitles() {
//            Subject subj = subject("s-null-title", "Math", "g1");
//            subj.setTitle(null);
//            when(subjectRepository.findAll()).thenReturn(List.of(subj));
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertNull(result.get(0).getTitle());
//        }
//
//        @Test
//        void getAllSubjects_allowsNullGradeIds() {
//            Subject subj = subject("s-null-grade", "Math", null);
//            when(subjectRepository.findAll()).thenReturn(List.of(subj));
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertNull(result.get(0).getGradeId());
//        }
//
//        @Test
//        void getAllSubjects_fetchesFreshListEachCall() {
//            when(subjectRepository.findAll()).thenReturn(List.of(subject("s1", "Math", "g1")))
//                    .thenReturn(List.of(subject("s2", "Science", "g2")));
//
//            subjectService.getAllSubjects();
//            List<Subject> secondCall = subjectService.getAllSubjects();
//
//            assertEquals("s2", secondCall.get(0).getId());
//        }
//
//        @Test
//        void getAllSubjects_callsRepositoryOnEveryInvocation() {
//            when(subjectRepository.findAll()).thenReturn(Collections.emptyList());
//
//            subjectService.getAllSubjects();
//            subjectService.getAllSubjects();
//
//            verify(subjectRepository, times(2)).findAll();
//        }
//
//        @Test
//        void getAllSubjects_neverTouchesGradeRepository() {
//            when(subjectRepository.findAll()).thenReturn(Collections.emptyList());
//
//            subjectService.getAllSubjects();
//
//            verifyNoInteractions(gradeRepository);
//        }
//
//        @Test
//        void getAllSubjects_propagatesRepositoryExceptions() {
//            when(subjectRepository.findAll()).thenThrow(new RuntimeException("db"));
//
//            assertThrows(RuntimeException.class, () -> subjectService.getAllSubjects());
//        }
//
//        @Test
//        void getAllSubjects_returnsSameInstanceProvidedByRepository() {
//            List<Subject> repoList = new ArrayList<>();
//            when(subjectRepository.findAll()).thenReturn(repoList);
//
//            List<Subject> result = subjectService.getAllSubjects();
//
//            assertSame(repoList, result);
//        }
//
//        @Test
//        void getAllSubjects_reflectsRepositoryMutationsAfterCall() {
//            List<Subject> repoList = new ArrayList<>();
//            when(subjectRepository.findAll()).thenReturn(repoList);
//
//            List<Subject> result = subjectService.getAllSubjects();
//            repoList.add(subject("later", "Later", "gLater"));
//
//            assertEquals(1, result.size());
//        }
//
//        @Test
//        void getAllSubjects_handlesSpecialCharacterNames() {
//            Subject special = subject("s-special", "Math & Science", "g1");
//            when(subjectRepository.findAll()).thenReturn(List.of(special));
//
//            assertEquals("Math & Science", subjectService.getAllSubjects().get(0).getName());
//        }
//
//        @Test
//        void getAllSubjects_handlesVeryShortNames() {
//            Subject shortName = subject("s-short", "A", "g1");
//            when(subjectRepository.findAll()).thenReturn(List.of(shortName));
//
//            assertEquals("A", subjectService.getAllSubjects().get(0).getName());
//        }
//
//        @Test
//        void getAllSubjects_handlesVeryLongNames() {
//            Subject longName = subject("s-long", "L".repeat(300), "g1");
//            when(subjectRepository.findAll()).thenReturn(List.of(longName));
//
//            assertEquals(300, subjectService.getAllSubjects().get(0).getName().length());
//        }
//
//        @Test
//        void getAllSubjects_handlesSubjectsWithoutIds() {
//            Subject noId = subject(null, "NoId", "g1");
//            when(subjectRepository.findAll()).thenReturn(List.of(noId));
//
//            assertNull(subjectService.getAllSubjects().get(0).getId());
//        }
//    }
//}
