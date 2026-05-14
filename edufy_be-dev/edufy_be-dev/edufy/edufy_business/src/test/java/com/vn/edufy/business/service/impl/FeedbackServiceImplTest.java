//package com.vn.edufy.business.service.impl;
//
//import com.vn.common_core.exception.BusinessException;
//import com.vn.edufy.business.domain.Feedback;
//import com.vn.edufy.business.domain.Session;
//import com.vn.edufy.business.domain.Student;
//import com.vn.edufy.business.domain.Tutor;
//import com.vn.edufy.business.dto.feedback.FeedbackAvgDTO;
//import com.vn.edufy.business.dto.feedback.FeedbackCreateDTO;
//import com.vn.edufy.business.dto.feedback.FeedbackDTO;
//import com.vn.edufy.business.dto.feedback.FeedbackModifyDTO;
//import com.vn.edufy.business.dto.feedback.FeedbackSearchDTO;
//import com.vn.edufy.business.dto.feedback.StarCount;
//import com.vn.edufy.business.service.impl.InteractionPublisher;
//import com.vn.edufy.business.repository.FeedbackRepository;
//import com.vn.edufy.business.repository.SessionRepository;
//import com.vn.edufy.business.repository.StudentRepository;
//import com.vn.edufy.business.repository.UserRepository;
//import com.vn.edufy.common.enums.aws.UserEventType;
//import com.vn.edufy.common.enums.session.Status;
//import org.junit.jupiter.api.BeforeEach;
//import org.junit.jupiter.api.Nested;
//import org.junit.jupiter.api.Test;
//import org.junit.jupiter.api.extension.ExtendWith;
//import org.mockito.ArgumentCaptor;
//import org.mockito.InOrder;
//import org.mockito.Mock;
//import org.mockito.junit.jupiter.MockitoExtension;
//import org.springframework.data.domain.Page;
//import org.springframework.data.domain.PageImpl;
//import org.springframework.data.domain.PageRequest;
//import org.springframework.data.domain.Pageable;
//import org.springframework.data.domain.Sort;
//
//import java.math.BigDecimal;
//import java.time.Instant;
//import java.util.List;
//import java.util.Optional;
//import java.util.Set;
//
//import static org.assertj.core.api.Assertions.assertThat;
//import static org.junit.jupiter.api.Assertions.assertThrows;
//import static org.mockito.ArgumentMatchers.any;
//import static org.mockito.Mockito.*;
//
//@ExtendWith(MockitoExtension.class)
//class FeedbackServiceImplTest {
//
//    private static final String STUDENT_ID = "student-id";
//    private static final String OTHER_STUDENT_ID = "student-id-2";
//    private static final String STUDENT_ACC_ID = "student-acc";
//    private static final String OTHER_STUDENT_ACC_ID = "student-acc-2";
//    private static final String TUTOR_ID = "tutor-id";
//    private static final String SESSION_ID = "session-id";
//    private static final String OTHER_SESSION_ID = "session-id-2";
//    private static final String SESSION_HEADER_ID = "login-session-id";
//    private static final String OTHER_TUTOR_ID = "other-tutor-id";
//    private static final String FEEDBACK_ID = "feedback-id";
//
//    @Mock
//    private UserRepository<Student> userStudentRepository;
//    @Mock
//    private UserRepository<Tutor> userTutorRepository;
//    @Mock
//    private FeedbackRepository feedbackRepository;
//    @Mock
//    private StudentRepository studentRepository;
//    @Mock
//    private InteractionPublisher interactionPublisher;
//    @Mock
//    private SessionRepository sessionRepository;
//
//    private FeedbackServiceImpl feedbackService;
//
//    @BeforeEach
//    void setUp() {
//        feedbackService = new FeedbackServiceImpl(
//                userStudentRepository,
//                userTutorRepository,
//                feedbackRepository,
//                studentRepository,
//                interactionPublisher,
//                sessionRepository
//        );
//    }
//
//    private FeedbackCreateDTO buildCreateDto(String studentAccId, BigDecimal star, String content) {
//        return FeedbackCreateDTO.builder()
//                .studentAccId(studentAccId)
//                .star(star)
//                .content(content)
//                .build();
//    }
//
//    private Student buildStudent(String id, String accountId, String username, String avatar) {
//        return Student.builder()
//                .id(id)
//                .accountId(accountId)
//                .username(username)
//                .avatar(avatar)
//                .build();
//    }
//
//    private Tutor buildTutor(String id) {
//        return Tutor.builder()
//                .id(id)
//                .build();
//    }
//
//    private Feedback buildFeedback(String id, String studentId, String tutorId, BigDecimal star, String content) {
//        return Feedback.builder()
//                .id(id)
//                .studentId(studentId)
//                .tutorId(tutorId)
//                .sessionId(SESSION_ID)
//                .star(star)
//                .content(content)
//                .build();
//    }
//
//    private void stubSession(String tutorId, Status status) {
//        when(sessionRepository.findSessionById(SESSION_ID))
//                .thenReturn(buildSession(SESSION_ID, tutorId, status));
//    }
//
//    private Session buildSession(String sessionId, String tutorId, Status status) {
//        return Session.builder()
//                .id(sessionId)
//                .tutorId(tutorId)
//                .status(status)
//                .build();
//    }
//
//    private FeedbackModifyDTO buildModifyDto(String id, BigDecimal star, String content) {
//        return FeedbackModifyDTO.builder()
//                .id(id)
//                .star(star)
//                .content(content)
//                .studentAccId(OTHER_STUDENT_ACC_ID)
//                .build();
//    }
//
//    private FeedbackSearchDTO buildSearchDto(String tutorId, int page, int size) {
//        FeedbackSearchDTO dto = new FeedbackSearchDTO();
//        dto.setTutorId(tutorId);
//        dto.setPage(page);
//        dto.setSize(size);
//        dto.setSortBy("createdDate");
//        dto.setSortDir("desc");
//        return dto;
//    }
//
//    private void stubSuccessfulCreation(Student student, Tutor tutor) {
//        when(userStudentRepository.getUserByAccountId(student.getAccountId())).thenReturn(student);
//        when(userTutorRepository.getUserById(tutor.getId())).thenReturn(Optional.of(tutor));
//        when(feedbackRepository.save(any(Feedback.class))).thenAnswer(invocation -> invocation.getArgument(0));
//        stubSession(tutor.getId(), Status.COMPLETED);
//    }
//
//    private void stubSuccessfulModification(Feedback existing, FeedbackModifyDTO dto) {
//        when(feedbackRepository.getFeedbackById(dto.getId())).thenReturn(Optional.of(existing));
//        when(feedbackRepository.save(existing)).thenReturn(existing);
//    }
//
//    private Page<Feedback> pageOf(Pageable pageable, List<Feedback> content, long total) {
//        return new PageImpl<>(content, pageable, total);
//    }
//
//    @Nested
//    class CreateFeedbackForTutorTest {
//
//        @Test
//        void createFeedbackForTutor_persistsAllCoreFields() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.valueOf(5), "Great job");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", "avatar");
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            Feedback result = feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            assertThat(result.getStudentId()).isEqualTo(STUDENT_ID);
//            assertThat(result.getTutorId()).isEqualTo(TUTOR_ID);
//            assertThat(result.getSessionId()).isEqualTo(SESSION_ID);
//            assertThat(result.getStar()).isEqualByComparingTo(BigDecimal.valueOf(5));
//            assertThat(result.getContent()).isEqualTo("Great job");
//        }
//
//        @Test
//        void createFeedbackForTutor_missingSession_throwsBusinessException() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(null);
//
//            assertThrows(BusinessException.class, () -> feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID));
//            verify(userStudentRepository, never()).getUserByAccountId(any());
//        }
//
//        @Test
//        void createFeedbackForTutor_sessionNotCompleted_throwsBusinessException() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            when(sessionRepository.findSessionById(SESSION_ID))
//                    .thenReturn(buildSession(SESSION_ID, TUTOR_ID, Status.PENDING));
//
//            assertThrows(BusinessException.class, () -> feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID));
//        }
//
//        @Test
//        void createFeedbackForTutor_missingStudent_throwsBusinessException() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            stubSession(TUTOR_ID, Status.COMPLETED);
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACC_ID)).thenReturn(null);
//
//            assertThrows(BusinessException.class, () -> feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID));
//        }
//
//        @Test
//        void createFeedbackForTutor_missingTutor_throwsBusinessException() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            stubSession(TUTOR_ID, Status.COMPLETED);
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACC_ID)).thenReturn(student);
//            when(userTutorRepository.getUserById(TUTOR_ID)).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID));
//        }
//
//        @Test
//        void createFeedbackForTutor_returnsSavedEntityFromRepository() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.valueOf(2), "saved");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            Feedback saved = buildFeedback("new-id", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(2), "saved");
//            stubSession(TUTOR_ID, Status.COMPLETED);
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACC_ID)).thenReturn(student);
//            when(userTutorRepository.getUserById(TUTOR_ID)).thenReturn(Optional.of(tutor));
//            when(feedbackRepository.save(any(Feedback.class))).thenReturn(saved);
//
//            Feedback result = feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            assertThat(result).isSameAs(saved);
//        }
//
//        @Test
//        void createFeedbackForTutor_usesStudentAccountIdWhileFetchingStudent() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            verify(userStudentRepository).getUserByAccountId(STUDENT_ACC_ID);
//        }
//
//        @Test
//        void createFeedbackForTutor_usesTutorIdWhileFetchingTutor() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            verify(userTutorRepository).getUserById(TUTOR_ID);
//        }
//
//        @Test
//        void createFeedbackForTutor_setsStudentIdFromStudentEntity() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent("custom-student", STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            Feedback result = feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            assertThat(result.getStudentId()).isEqualTo("custom-student");
//        }
//
//        @Test
//        void createFeedbackForTutor_setsTutorIdFromSession() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(OTHER_TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            Feedback result = feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            assertThat(result.getTutorId()).isEqualTo(OTHER_TUTOR_ID);
//        }
//
//        @Test
//        void createFeedbackForTutor_acceptsFractionalStarRating() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, new BigDecimal("4.75"), "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            Feedback result = feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            assertThat(result.getStar()).isEqualByComparingTo(new BigDecimal("4.75"));
//        }
//
//        @Test
//        void createFeedbackForTutor_allowsNullContent() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, null);
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            Feedback result = feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            assertThat(result.getContent()).isNull();
//        }
//
//        @Test
//        void createFeedbackForTutor_allowsBlankContent() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "   ");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            Feedback result = feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            assertThat(result.getContent()).isEqualTo("   ");
//        }
//
//        @Test
//        void createFeedbackForTutor_allowsNullStar() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, null, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            Feedback result = feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            assertThat(result.getStar()).isNull();
//        }
//
//        @Test
//        void createFeedbackForTutor_doesNotCallTutorRepositoryWhenStudentMissing() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            stubSession(TUTOR_ID, Status.COMPLETED);
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACC_ID)).thenReturn(null);
//
//            assertThrows(BusinessException.class, () -> feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID));
//            verify(userTutorRepository, never()).getUserById(any());
//        }
//
//        @Test
//        void createFeedbackForTutor_doesNotSaveWhenStudentMissing() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            stubSession(TUTOR_ID, Status.COMPLETED);
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACC_ID)).thenReturn(null);
//
//            assertThrows(BusinessException.class, () -> feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID));
//            verify(feedbackRepository, never()).save(any());
//        }
//
//        @Test
//        void createFeedbackForTutor_doesNotSaveWhenTutorMissing() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            stubSession(TUTOR_ID, Status.COMPLETED);
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACC_ID)).thenReturn(student);
//            when(userTutorRepository.getUserById(TUTOR_ID)).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID));
//            verify(feedbackRepository, never()).save(any());
//        }
//
//        @Test
//        void createFeedbackForTutor_callsSaveExactlyOnceOnSuccess() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            verify(feedbackRepository, times(1)).save(any(Feedback.class));
//        }
//
//        @Test
//        void createFeedbackForTutor_propagatesRepositoryException() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSession(TUTOR_ID, Status.COMPLETED);
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACC_ID)).thenReturn(student);
//            when(userTutorRepository.getUserById(TUTOR_ID)).thenReturn(Optional.of(tutor));
//            when(feedbackRepository.save(any(Feedback.class))).thenThrow(new RuntimeException("db down"));
//
//            assertThrows(RuntimeException.class, () -> feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID));
//        }
//
//        @Test
//        void createFeedbackForTutor_invokesRepositoriesInOrder() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            InOrder inOrder = inOrder(sessionRepository, userStudentRepository, userTutorRepository, feedbackRepository);
//            inOrder.verify(sessionRepository).findSessionById(SESSION_ID);
//            inOrder.verify(userStudentRepository).getUserByAccountId(STUDENT_ACC_ID);
//            inOrder.verify(userTutorRepository).getUserById(TUTOR_ID);
//            inOrder.verify(feedbackRepository).save(any(Feedback.class));
//        }
//
//        @Test
//        void createFeedbackForTutor_buildsNewFeedbackInstancePerInvocation() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//            feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            ArgumentCaptor<Feedback> captor = ArgumentCaptor.forClass(Feedback.class);
//            verify(feedbackRepository, times(2)).save(captor.capture());
//            List<Feedback> saved = captor.getAllValues();
//            assertThat(saved.get(0)).isNotSameAs(saved.get(1));
//        }
//
//        @Test
//        void createFeedbackForTutor_passesContentVerbatim() {
//            String content = "Multi-line\ncontent\tvalue";
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.ONE, content);
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            Feedback result = feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            assertThat(result.getContent()).isEqualTo(content);
//        }
//
//        @Test
//        void createFeedbackForTutor_publishesPersonalizeEvent() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.valueOf(4), "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            verify(interactionPublisher).publish(STUDENT_ID, TUTOR_ID, SESSION_HEADER_ID, UserEventType.RATE_ITEM, BigDecimal.valueOf(4));
//        }
//
//        @Test
//        void createFeedbackForTutor_persistsStudentInteraction() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.valueOf(3), "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            verify(interactionPublisher).publish(STUDENT_ID, TUTOR_ID, SESSION_HEADER_ID, UserEventType.RATE_ITEM, BigDecimal.valueOf(3));
//        }
//
//        @Test
//        void createFeedbackForTutor_publishesFeedbackEventWhenContentPresent() {
//            FeedbackCreateDTO dto = buildCreateDto(STUDENT_ACC_ID, BigDecimal.valueOf(5), "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "student", null);
//            Tutor tutor = buildTutor(TUTOR_ID);
//            stubSuccessfulCreation(student, tutor);
//
//            feedbackService.createFeedbackForTutor(dto, SESSION_ID, SESSION_HEADER_ID);
//
//            InOrder inOrder = inOrder(interactionPublisher);
//            inOrder.verify(interactionPublisher).publish(STUDENT_ID, TUTOR_ID, SESSION_HEADER_ID, UserEventType.RATE_ITEM, BigDecimal.valueOf(5));
//            inOrder.verify(interactionPublisher).publish(STUDENT_ID, TUTOR_ID, SESSION_HEADER_ID, UserEventType.FEEDBACK, null);
//        }
//    }
//
//    @Nested
//    class ModifyFeedbackForTutorTest {
//
//        @Test
//        void modifyFeedbackForTutor_updatesStarAndContent() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(4), "New");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getStar()).isEqualByComparingTo(BigDecimal.valueOf(4));
//            assertThat(existing.getContent()).isEqualTo("New");
//        }
//
//        @Test
//        void modifyFeedbackForTutor_publishesRatingAndFeedbackEvents() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(2), "New content");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            InOrder inOrder = inOrder(interactionPublisher);
//            inOrder.verify(interactionPublisher).publish(STUDENT_ID, TUTOR_ID, SESSION_HEADER_ID, UserEventType.RATE_ITEM, BigDecimal.valueOf(2));
//            inOrder.verify(interactionPublisher).publish(STUDENT_ID, TUTOR_ID, SESSION_HEADER_ID, UserEventType.FEEDBACK, null);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_returnsRepositoryResult() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.TEN, "value");
//            Feedback saved = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.TEN, "value");
//            stubSuccessfulModification(existing, dto);
//            when(feedbackRepository.save(existing)).thenReturn(saved);
//
//            Feedback result = feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(result).isSameAs(saved);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_feedbackMissing_throwsBusinessException() {
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.ONE, "value");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID));
//        }
//
//        @Test
//        void modifyFeedbackForTutor_preservesStudentAndTutorIds() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(2), "New");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getStudentId()).isEqualTo(STUDENT_ID);
//            assertThat(existing.getTutorId()).isEqualTo(TUTOR_ID);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_invokesLookupWithProvidedId() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.ONE, "Old");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            verify(feedbackRepository).getFeedbackById(FEEDBACK_ID);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_callsSaveExactlyOnce() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.ONE, "Old");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            verify(feedbackRepository, times(1)).save(existing);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_allowsNullContent() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(3), null);
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getContent()).isNull();
//        }
//
//        @Test
//        void modifyFeedbackForTutor_allowsNullStar() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(2), "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, null, "Updated");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getStar()).isNull();
//        }
//
//        @Test
//        void modifyFeedbackForTutor_allowsBlankContent() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(2), "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(2), "  ");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getContent()).isEqualTo("  ");
//        }
//
//        @Test
//        void modifyFeedbackForTutor_propagatesRepositoryException() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.ONE, "Old");
//            stubSuccessfulModification(existing, dto);
//            when(feedbackRepository.save(existing)).thenThrow(new RuntimeException("db error"));
//
//            assertThrows(RuntimeException.class, () -> feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID));
//        }
//
//        @Test
//        void modifyFeedbackForTutor_overwritesExistingStar() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ZERO, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(5), "Old");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getStar()).isEqualByComparingTo(BigDecimal.valueOf(5));
//        }
//
//        @Test
//        void modifyFeedbackForTutor_overwritesExistingContent() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ZERO, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.ZERO, "Brand new");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getContent()).isEqualTo("Brand new");
//        }
//
//        @Test
//        void modifyFeedbackForTutor_doesNotSaveWhenLookupFails() {
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.ONE, "value");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID));
//            verify(feedbackRepository, never()).save(any());
//        }
//
//        @Test
//        void modifyFeedbackForTutor_invokesLookupBeforeSave() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.ONE, "Old");
//            stubSuccessfulModification(existing, dto);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            InOrder inOrder = inOrder(feedbackRepository);
//            inOrder.verify(feedbackRepository).getFeedbackById(FEEDBACK_ID);
//            inOrder.verify(feedbackRepository).save(existing);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_returnsSameInstanceWhenRepositoryReturnsExisting() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.ONE, "Old");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//            when(feedbackRepository.save(existing)).thenReturn(existing);
//
//            Feedback result = feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(result).isSameAs(existing);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_handlesHighPrecisionStar() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            BigDecimal newStar = new BigDecimal("3.3333");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, newStar, "Old");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//            when(feedbackRepository.save(existing)).thenReturn(existing);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getStar()).isEqualByComparingTo(newStar);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_supportsSequentialUpdates() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//            when(feedbackRepository.save(existing)).thenReturn(existing);
//
//            feedbackService.modifyFeedbackForTutor(buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(2), "First"), SESSION_HEADER_ID);
//            feedbackService.modifyFeedbackForTutor(buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(4), "Second"), SESSION_HEADER_ID);
//
//            assertThat(existing.getStar()).isEqualByComparingTo(BigDecimal.valueOf(4));
//            assertThat(existing.getContent()).isEqualTo("Second");
//            verify(feedbackRepository, times(2)).save(existing);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_ignoresDtoStudentAccountIdField() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(3), "New");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//            when(feedbackRepository.save(existing)).thenReturn(existing);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getStudentId()).isEqualTo(STUDENT_ID);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_doesNotTouchStudentRepository() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.valueOf(2), "New");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//            when(feedbackRepository.save(existing)).thenReturn(existing);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            verifyNoInteractions(userStudentRepository);
//        }
//
//        @Test
//        void modifyFeedbackForTutor_allowsLargeContentPayload() {
//            String largeContent = "x".repeat(1000);
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "Old");
//            FeedbackModifyDTO dto = buildModifyDto(FEEDBACK_ID, BigDecimal.ONE, largeContent);
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//            when(feedbackRepository.save(existing)).thenReturn(existing);
//
//            feedbackService.modifyFeedbackForTutor(dto, SESSION_HEADER_ID);
//
//            assertThat(existing.getContent()).isEqualTo(largeContent);
//        }
//    }
//
//    @Nested
//    class GetFeedbackByTutorIdTest {
//
//        @Test
//        void getFeedbackByTutorId_mapsStudentInfoWhenAvailable() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 10);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(4), "content");
//            feedback.setCreatedDate(Instant.now());
//            Page<Feedback> page = pageOf(pageable, List.of(feedback), 1);
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "username", "avatar.png");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID)).thenReturn(page);
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of(student));
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            FeedbackDTO first = result.getContent().get(0);
//            assertThat(first.getStudentAccId()).isEqualTo(STUDENT_ACC_ID);
//            assertThat(first.getStudentUsername()).isEqualTo("username");
//            assertThat(first.getAvatarUrl()).isEqualTo("avatar.png");
//        }
//
//        @Test
//        void getFeedbackByTutorId_handlesMissingStudentInfo() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(5), "content");
//            Page<Feedback> page = pageOf(pageable, List.of(feedback), 1);
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID)).thenReturn(page);
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of());
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            FeedbackDTO first = result.getContent().get(0);
//            assertThat(first.getStudentAccId()).isNull();
//            assertThat(first.getStudentUsername()).isNull();
//            assertThat(first.getAvatarUrl()).isNull();
//        }
//
//        @Test
//        void getFeedbackByTutorId_usesPageableFromSearchDto() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 2, 5);
//            Pageable pageable = dto.toPageable();
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(), 0));
//            when(studentRepository.getStudentByIds(Set.of())).thenReturn(List.of());
//
//            feedbackService.getFeedbackByTutorId(dto);
//
//            verify(feedbackRepository).getFeedbackByTutorId(pageable, TUTOR_ID);
//        }
//
//        @Test
//        void getFeedbackByTutorId_fetchesDistinctStudentIds() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 10);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback1 = buildFeedback("f1", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c1");
//            Feedback feedback2 = buildFeedback("f2", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c2");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback1, feedback2), 2));
//            when(studentRepository.getStudentByIds(any())).thenReturn(List.of());
//
//            feedbackService.getFeedbackByTutorId(dto);
//
//            ArgumentCaptor<Set<String>> captor = ArgumentCaptor.forClass(Set.class);
//            verify(studentRepository).getStudentByIds(captor.capture());
//            assertThat(captor.getValue()).containsExactly(STUDENT_ID);
//        }
//
//        @Test
//        void getFeedbackByTutorId_returnsEmptyPageWhenRepositoryEmpty() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 5);
//            Pageable pageable = dto.toPageable();
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(), 0));
//            when(studentRepository.getStudentByIds(Set.of())).thenReturn(List.of());
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent()).isEmpty();
//        }
//
//        @Test
//        void getFeedbackByTutorId_callsStudentRepositoryWithEmptySetWhenNoFeedback() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 5);
//            Pageable pageable = dto.toPageable();
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(), 0));
//            when(studentRepository.getStudentByIds(Set.of())).thenReturn(List.of());
//
//            feedbackService.getFeedbackByTutorId(dto);
//
//            verify(studentRepository).getStudentByIds(Set.of());
//        }
//
//        @Test
//        void getFeedbackByTutorId_copiesFeedbackId() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback("feedback-123", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "content");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of());
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getId()).isEqualTo("feedback-123");
//        }
//
//        @Test
//        void getFeedbackByTutorId_copiesCreatedDate() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Instant created = Instant.parse("2023-01-01T00:00:00Z");
//            Feedback feedback = buildFeedback("fid", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "content");
//            feedback.setCreatedDate(created);
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of());
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getCreatedDate()).isEqualTo(created);
//        }
//
//        @Test
//        void getFeedbackByTutorId_copiesContent() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback("fid", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "custom-content");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of());
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getContent()).isEqualTo("custom-content");
//        }
//
//        @Test
//        void getFeedbackByTutorId_copiesStarRating() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback("fid", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(3), "content");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of());
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getStar()).isEqualByComparingTo(BigDecimal.valueOf(3));
//        }
//
//        @Test
//        void getFeedbackByTutorId_studentAccIdNullableWhenMissingAccount() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback("fid", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, null, "user", "avatar");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of(student));
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getStudentAccId()).isNull();
//        }
//
//        @Test
//        void getFeedbackByTutorId_studentUsernameNullableWhenMissing() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback("fid", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, null, "avatar");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of(student));
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getStudentUsername()).isNull();
//        }
//
//        @Test
//        void getFeedbackByTutorId_avatarNullableWhenMissing() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback("fid", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "content");
//            Student student = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "user", null);
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of(student));
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getAvatarUrl()).isNull();
//        }
//
//        @Test
//        void getFeedbackByTutorId_handlesMultipleStudents() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 2);
//            Pageable pageable = dto.toPageable();
//            Feedback f1 = buildFeedback("f1", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c1");
//            Feedback f2 = buildFeedback("f2", OTHER_STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(2), "c2");
//            Student s1 = buildStudent(STUDENT_ID, STUDENT_ACC_ID, "user1", "avatar1");
//            Student s2 = buildStudent(OTHER_STUDENT_ID, OTHER_STUDENT_ACC_ID, "user2", "avatar2");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(f1, f2), 2));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID, OTHER_STUDENT_ID))).thenReturn(List.of(s1, s2));
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent()).hasSize(2);
//        }
//
//        @Test
//        void getFeedbackByTutorId_ignoresUnmappedStudents() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback("fid", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "content");
//            Student unrelated = buildStudent("other", "acc", "user", "avatar");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of(unrelated));
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            FeedbackDTO first = result.getContent().get(0);
//            assertThat(first.getStudentAccId()).isNull();
//        }
//
//        @Test
//        void getFeedbackByTutorId_preservesFeedbackOrder() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 2);
//            Pageable pageable = dto.toPageable();
//            Feedback f1 = buildFeedback("f1", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c1");
//            Feedback f2 = buildFeedback("f2", OTHER_STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(2), "c2");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(f1, f2), 2));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID, OTHER_STUDENT_ID))).thenReturn(List.of());
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getId()).isEqualTo("f1");
//            assertThat(result.getContent().get(1).getId()).isEqualTo("f2");
//        }
//
//        @Test
//        void getFeedbackByTutorId_callsRepositoryWithTutorIdFromDto() {
//            FeedbackSearchDTO dto = buildSearchDto(OTHER_TUTOR_ID, 1, 3);
//            Pageable pageable = dto.toPageable();
//            when(feedbackRepository.getFeedbackByTutorId(pageable, OTHER_TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(), 0));
//            when(studentRepository.getStudentByIds(Set.of())).thenReturn(List.of());
//
//            feedbackService.getFeedbackByTutorId(dto);
//
//            verify(feedbackRepository).getFeedbackByTutorId(pageable, OTHER_TUTOR_ID);
//        }
//
//        @Test
//        void getFeedbackByTutorId_invokesToPageableOnce() {
//            FeedbackSearchDTO dto = mock(FeedbackSearchDTO.class);
//            Pageable pageable = PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "createdDate"));
//            when(dto.toPageable()).thenReturn(pageable);
//            when(dto.getTutorId()).thenReturn(TUTOR_ID);
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(), 0));
//            when(studentRepository.getStudentByIds(Set.of())).thenReturn(List.of());
//
//            feedbackService.getFeedbackByTutorId(dto);
//
//            verify(dto, times(1)).toPageable();
//        }
//
//        @Test
//        void getFeedbackByTutorId_handlesNullStar() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback("fid", STUDENT_ID, TUTOR_ID, null, "content");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of());
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getStar()).isNull();
//        }
//
//        @Test
//        void getFeedbackByTutorId_handlesNullContent() {
//            FeedbackSearchDTO dto = buildSearchDto(TUTOR_ID, 0, 1);
//            Pageable pageable = dto.toPageable();
//            Feedback feedback = buildFeedback("fid", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, null);
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(feedback), 1));
//            when(studentRepository.getStudentByIds(Set.of(STUDENT_ID))).thenReturn(List.of());
//
//            Page<FeedbackDTO> result = feedbackService.getFeedbackByTutorId(dto);
//
//            assertThat(result.getContent().get(0).getContent()).isNull();
//        }
//    }
//
//    @Nested
//    class GetFeedbackAverageTest {
//
//        @Test
//        void getFeedbackAverage_calculatesAverageAndDistribution() {
//            Pageable unpaged = Pageable.unpaged();
//            Feedback fiveStar = buildFeedback("f1", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(5), "c");
//            Feedback fourStar = buildFeedback("f2", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(4), "c");
//            Feedback threeStar = buildFeedback("f3", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(3), "c");
//            when(feedbackRepository.getFeedbackByTutorId(unpaged, TUTOR_ID))
//                    .thenReturn(pageOf(unpaged, List.of(fiveStar, fourStar, threeStar), 3));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getAverage()).isEqualTo((5 + 4 + 3) / 3.0);
//            assertThat(result.getRatingDistribution().getFive()).isEqualTo(1);
//            assertThat(result.getRatingDistribution().getFour()).isEqualTo(1);
//            assertThat(result.getRatingDistribution().getThree()).isEqualTo(1);
//        }
//
//        @Test
//        void getFeedbackAverage_handlesEmptyFeedbacks() {
//            when(feedbackRepository.getFeedbackByTutorId(Pageable.unpaged(), TUTOR_ID))
//                    .thenReturn(pageOf(Pageable.unpaged(), List.of(), 0));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getTotal()).isEqualTo(0);
//            assertThat(result.getAverage()).isEqualTo(0.0);
//        }
//
//        @Test
//        void getFeedbackAverage_capsTotalAtIntegerMax() {
//            long huge = (long) Integer.MAX_VALUE + 50L;
//            Feedback oneStar = buildFeedback("f", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackByTutorId(Pageable.unpaged(), TUTOR_ID))
//                    .thenReturn(pageOf(Pageable.unpaged(), List.of(oneStar), huge));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getTotal()).isEqualTo(Integer.MAX_VALUE);
//        }
//
//        @Test
//        void getFeedbackAverage_groupsByIntValueOfStar() {
//            Feedback fourPointSeven = buildFeedback("f1", STUDENT_ID, TUTOR_ID, new BigDecimal("4.7"), "c");
//            Feedback fourPointTwo = buildFeedback("f2", STUDENT_ID, TUTOR_ID, new BigDecimal("4.2"), "c");
//            Feedback onePointNine = buildFeedback("f3", STUDENT_ID, TUTOR_ID, new BigDecimal("1.9"), "c");
//            when(feedbackRepository.getFeedbackByTutorId(Pageable.unpaged(), TUTOR_ID))
//                    .thenReturn(pageOf(Pageable.unpaged(), List.of(fourPointSeven, fourPointTwo, onePointNine), 3));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getRatingDistribution().getFour()).isEqualTo(2);
//            assertThat(result.getRatingDistribution().getOne()).isEqualTo(1);
//        }
//
//        @Test
//        void getFeedbackAverage_defaultDistributionWhenNoRatingsPresent() {
//            when(feedbackRepository.getFeedbackByTutorId(Pageable.unpaged(), TUTOR_ID))
//                    .thenReturn(pageOf(Pageable.unpaged(), List.of(), 0));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            StarCount distribution = result.getRatingDistribution();
//            assertThat(distribution.getOne()).isEqualTo(0);
//            assertThat(distribution.getTwo()).isEqualTo(0);
//            assertThat(distribution.getThree()).isEqualTo(0);
//            assertThat(distribution.getFour()).isEqualTo(0);
//            assertThat(distribution.getFive()).isEqualTo(0);
//        }
//
//        @Test
//        void getFeedbackAverage_callsRepositoryWithUnpaged() {
//            when(feedbackRepository.getFeedbackByTutorId(Pageable.unpaged(), TUTOR_ID))
//                    .thenReturn(pageOf(Pageable.unpaged(), List.of(), 0));
//
//            feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            verify(feedbackRepository).getFeedbackByTutorId(Pageable.unpaged(), TUTOR_ID);
//        }
//
//        @Test
//        void getFeedbackAverage_setsTutorIdOnResult() {
//            when(feedbackRepository.getFeedbackByTutorId(Pageable.unpaged(), TUTOR_ID))
//                    .thenReturn(pageOf(Pageable.unpaged(), List.of(), 0));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getTutorId()).isEqualTo(TUTOR_ID);
//        }
//
//        @Test
//        void getFeedbackAverage_usesTotalElementsWhenWithinIntegerRange() {
//            Pageable pageable = Pageable.unpaged();
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(), 15));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getTotal()).isEqualTo(15);
//        }
//
//        @Test
//        void getFeedbackAverage_averageReflectsActualContentSize() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback fiveStar = buildFeedback("f1", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(5), "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(fiveStar), 100));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getAverage()).isEqualTo(5.0);
//        }
//
//        @Test
//        void getFeedbackAverage_ratingDistributionSumMatchesCount() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback a = buildFeedback("a", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            Feedback b = buildFeedback("b", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(2), "c");
//            Feedback c = buildFeedback("c", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(5), "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(a, b, c), 3));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            int sum = result.getRatingDistribution().getOne()
//                    + result.getRatingDistribution().getTwo()
//                    + result.getRatingDistribution().getFive();
//            assertThat(sum).isEqualTo(result.getTotal());
//        }
//
//        @Test
//        void getFeedbackAverage_countsOneStarRatings() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback one = buildFeedback("a", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(one), 1));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getRatingDistribution().getOne()).isEqualTo(1);
//        }
//
//        @Test
//        void getFeedbackAverage_countsTwoStarRatings() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback two = buildFeedback("a", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(2), "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(two), 1));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getRatingDistribution().getTwo()).isEqualTo(1);
//        }
//
//        @Test
//        void getFeedbackAverage_countsThreeStarRatings() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback three = buildFeedback("a", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(3), "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(three), 1));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getRatingDistribution().getThree()).isEqualTo(1);
//        }
//
//        @Test
//        void getFeedbackAverage_countsFourStarRatings() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback four = buildFeedback("a", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(4), "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(four), 1));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getRatingDistribution().getFour()).isEqualTo(1);
//        }
//
//        @Test
//        void getFeedbackAverage_countsFiveStarRatings() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback five = buildFeedback("a", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(5), "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(five), 1));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getRatingDistribution().getFive()).isEqualTo(1);
//        }
//
//        @Test
//        void getFeedbackAverage_averageIsZeroWhenStarsZero() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback zero = buildFeedback("a", STUDENT_ID, TUTOR_ID, BigDecimal.ZERO, "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(zero), 1));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getAverage()).isEqualTo(0.0);
//        }
//
//        @Test
//        void getFeedbackAverage_handlesMixedTotalsAndContent() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback zero = buildFeedback("a", STUDENT_ID, TUTOR_ID, BigDecimal.ZERO, "c");
//            Feedback three = buildFeedback("b", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(3), "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(zero, three), 4));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getTotal()).isEqualTo(4);
//            assertThat(result.getAverage()).isEqualTo(1.5);
//        }
//
//        @Test
//        void getFeedbackAverage_returnsNonNullRatingDistribution() {
//            when(feedbackRepository.getFeedbackByTutorId(Pageable.unpaged(), TUTOR_ID))
//                    .thenReturn(pageOf(Pageable.unpaged(), List.of(), 0));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getRatingDistribution()).isNotNull();
//        }
//
//        @Test
//        void getFeedbackAverage_distributionCountsMatchIntValueTruncation() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback fourPointNine = buildFeedback("a", STUDENT_ID, TUTOR_ID, new BigDecimal("4.99"), "c");
//            Feedback fourPointOne = buildFeedback("b", STUDENT_ID, TUTOR_ID, new BigDecimal("4.01"), "c");
//            Feedback twoPointNine = buildFeedback("c", STUDENT_ID, TUTOR_ID, new BigDecimal("2.99"), "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(fourPointNine, fourPointOne, twoPointNine), 3));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getRatingDistribution().getFour()).isEqualTo(2);
//            assertThat(result.getRatingDistribution().getTwo()).isEqualTo(1);
//        }
//
//        @Test
//        void getFeedbackAverage_usesRepositoryTotalEvenWhenLessThanContentSize() {
//            Pageable pageable = Pageable.unpaged();
//            Feedback five = buildFeedback("a", STUDENT_ID, TUTOR_ID, BigDecimal.valueOf(5), "c");
//            Feedback one = buildFeedback("b", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackByTutorId(pageable, TUTOR_ID))
//                    .thenReturn(pageOf(pageable, List.of(five, one), 1));
//
//            FeedbackAvgDTO result = feedbackService.getFeedbackAverage(TUTOR_ID);
//
//            assertThat(result.getTotal()).isEqualTo(1);
//            assertThat(result.getAverage()).isEqualTo(3.0);
//        }
//    }
//
//    @Nested
//    class DeleteFeedbackTest {
//
//        @Test
//        void deleteFeedback_removesExistingFeedback() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository).deleteFeedback(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_feedbackMissing_throwsBusinessException() {
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> feedbackService.deleteFeedback(FEEDBACK_ID));
//        }
//
//        @Test
//        void deleteFeedback_doesNotDeleteWhenLookupFails() {
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> feedbackService.deleteFeedback(FEEDBACK_ID));
//            verify(feedbackRepository, never()).deleteFeedback(any());
//        }
//
//        @Test
//        void deleteFeedback_passesExactIdToDelete() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class);
//            verify(feedbackRepository).deleteFeedback(captor.capture());
//            assertThat(captor.getValue()).isEqualTo(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_callsLookupWithProvidedId() {
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository).getFeedbackById(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_callsDeleteExactlyOnce() {
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository, times(1)).deleteFeedback(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_worksWhenEntityIdDiffersFromInput() {
//            Feedback existing = buildFeedback("different-id", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository).deleteFeedback(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_propagatesDeleteException() {
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//            doThrow(new RuntimeException("db")).when(feedbackRepository).deleteFeedback(FEEDBACK_ID);
//
//            assertThrows(RuntimeException.class, () -> feedbackService.deleteFeedback(FEEDBACK_ID));
//        }
//
//        @Test
//        void deleteFeedback_supportsMultipleInvocations() {
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//            when(feedbackRepository.getFeedbackById(OTHER_TUTOR_ID)).thenReturn(Optional.of(buildFeedback(OTHER_TUTOR_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//            feedbackService.deleteFeedback(OTHER_TUTOR_ID);
//
//            verify(feedbackRepository).deleteFeedback(FEEDBACK_ID);
//            verify(feedbackRepository).deleteFeedback(OTHER_TUTOR_ID);
//        }
//
//        @Test
//        void deleteFeedback_invokesLookupBeforeDelete() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            InOrder inOrder = inOrder(feedbackRepository);
//            inOrder.verify(feedbackRepository).getFeedbackById(FEEDBACK_ID);
//            inOrder.verify(feedbackRepository).deleteFeedback(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_performsSingleLookup() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository, times(1)).getFeedbackById(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_doesNotDeleteDifferentId() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository, never()).deleteFeedback(OTHER_TUTOR_ID);
//        }
//
//        @Test
//        void deleteFeedback_alwaysChecksExistenceEvenIfDeleteStubbed() {
//            doNothing().when(feedbackRepository).deleteFeedback(FEEDBACK_ID);
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository).getFeedbackById(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_handlesEntityWithAdditionalFields() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            existing.setCreatedDate(Instant.now());
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository).deleteFeedback(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_acceptsBlankIdentifier() {
//            when(feedbackRepository.getFeedbackById("")).thenReturn(Optional.of(buildFeedback("", STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//
//            feedbackService.deleteFeedback("");
//
//            verify(feedbackRepository).deleteFeedback("");
//        }
//
//        @Test
//        void deleteFeedback_acceptsNullIdentifier() {
//            when(feedbackRepository.getFeedbackById(null)).thenReturn(Optional.of(buildFeedback(null, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//
//            feedbackService.deleteFeedback(null);
//
//            verify(feedbackRepository).deleteFeedback(null);
//        }
//
//        @Test
//        void deleteFeedback_propagatesLookupException() {
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenThrow(new RuntimeException("db"));
//
//            assertThrows(RuntimeException.class, () -> feedbackService.deleteFeedback(FEEDBACK_ID));
//        }
//
//        @Test
//        void deleteFeedback_handlesEntityWithDifferentStudent() {
//            Feedback existing = buildFeedback(FEEDBACK_ID, OTHER_STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c");
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(existing));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository).deleteFeedback(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_handlesRepositoryDeleteReturningImmediately() {
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository).deleteFeedback(FEEDBACK_ID);
//        }
//
//        @Test
//        void deleteFeedback_handlesMultipleSequentialDeletesForSameId() {
//            when(feedbackRepository.getFeedbackById(FEEDBACK_ID)).thenReturn(Optional.of(buildFeedback(FEEDBACK_ID, STUDENT_ID, TUTOR_ID, BigDecimal.ONE, "c")));
//
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//            feedbackService.deleteFeedback(FEEDBACK_ID);
//
//            verify(feedbackRepository, times(2)).deleteFeedback(FEEDBACK_ID);
//        }
//    }
//}
