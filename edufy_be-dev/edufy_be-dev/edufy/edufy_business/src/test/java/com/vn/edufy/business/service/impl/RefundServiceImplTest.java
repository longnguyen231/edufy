//package com.vn.edufy.business.service.impl;
//
//import com.vn.common_core.exception.BusinessException;
//import com.vn.edufy.business.domain.*;
//import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
//import com.vn.edufy.business.dto.qrcode.QrCodeData;
//import com.vn.edufy.business.dto.refund.*;
//import com.vn.edufy.business.repository.*;
//import com.vn.edufy.common.enums.attachment.EntityType;
//import com.vn.edufy.common.enums.session.Status;
//import org.junit.jupiter.api.AfterEach;
//import org.junit.jupiter.api.BeforeEach;
//import org.junit.jupiter.api.Nested;
//import org.junit.jupiter.api.Test;
//import org.junit.jupiter.api.extension.ExtendWith;
//import org.mockito.ArgumentCaptor;
//import org.mockito.Mock;
//import org.mockito.Mockito;
//import org.mockito.junit.jupiter.MockitoExtension;
//import org.mockito.junit.jupiter.MockitoSettings;
//import org.mockito.quality.Strictness;
//import org.springframework.data.domain.Page;
//import org.springframework.data.domain.PageImpl;
//import org.springframework.data.domain.PageRequest;
//import org.springframework.data.domain.Pageable;
//import org.springframework.security.core.context.SecurityContext;
//import org.springframework.security.core.context.SecurityContextHolder;
//import org.springframework.security.oauth2.jwt.Jwt;
//import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
//
//import java.math.BigDecimal;
//import java.time.Instant;
//import java.time.LocalDate;
//import java.time.LocalDateTime;
//import java.time.LocalTime;
//import java.util.ArrayList;
//import java.util.List;
//import java.util.Optional;
//import java.util.Set;
//
//import static org.junit.jupiter.api.Assertions.*;
//import static org.mockito.ArgumentMatchers.*;
//import static org.mockito.Mockito.*;
//
//@ExtendWith(MockitoExtension.class)
//@MockitoSettings(strictness = Strictness.LENIENT)
//class RefundServiceImplTest {
//
//    private static final String STUDENT_ID = "student-id";
//    private static final String STUDENT_ACCOUNT_ID = "student-account";
//    private static final String STUDENT_USERNAME = "student.username";
//    private static final String ORDER_ID = "order-id";
//    private static final String ORDER_ITEM_ID = "order-item-id";
//    private static final String SESSION_ID = "session-id";
//    private static final BigDecimal PRICE = BigDecimal.valueOf(500_000);
//
//    @Mock
//    private RefundRepository refundRepository;
//    @Mock
//    private OrderItemRepository orderItemRepository;
//    @Mock
//    private SessionRepository sessionRepository;
//    @Mock
//    private OrderRepository orderRepository;
//    @Mock
//    private UserRepository<Student> userStudentRepository;
//    @Mock
//    private UserRepository<Tutor> userTutorRepository;
//    @Mock
//    private AttachmentRepository attachmentRepository;
//    @Mock
//    private StudentRepository studentRepository;
//    @Mock
//    private QrCodeRepository qrCodeRepository;
//    @Mock
//    private NotificationKafkaProducerRepository notificationKafkaProducerRepository;
//    @Mock
//    private NotificationRepository notificationRepository;
//    @Mock
//    private AdminRepository adminRepository;
//
//    private RefundServiceImpl refundService;
//
////    @BeforeEach
////    void setUpDefaults() {
////        when(userTutorRepository.getUserById(anyString())).thenReturn(Optional.of(buildTutor()));
////        when(userStudentRepository.getUserByAccountId(any())).thenReturn(buildStudent());
////        refundService = new RefundServiceImpl(
////                refundRepository,
////                orderItemRepository,
////                sessionRepository,
////                orderRepository,
////                userStudentRepository,
////                userTutorRepository,
////                attachmentRepository,
////                studentRepository,
////                qrCodeRepository,
////                notificationKafkaProducerRepository,
////                notificationRepository,
////                adminRepository
////        );
////    }
//
//    @AfterEach
//    void tearDown() {
//        SecurityContextHolder.clearContext();
//    }
//
//    private void mockCurrentStudent() {
//        Jwt jwt = Jwt.withTokenValue("token")
//                .header("alg", "none")
//                .claim("sub", STUDENT_ACCOUNT_ID)
//                .claim("preferred_username", STUDENT_USERNAME)
//                .build();
//        SecurityContext context = SecurityContextHolder.createEmptyContext();
//        context.setAuthentication(new JwtAuthenticationToken(jwt));
//        SecurityContextHolder.setContext(context);
//        when(userTutorRepository.getUserById(anyString())).thenReturn(Optional.of(buildTutor()));
//    }
//
//    private Student buildStudent() {
//        return Student.builder()
//                .id(STUDENT_ID)
//                .accountId(STUDENT_ACCOUNT_ID)
//                .username(STUDENT_USERNAME)
//                .email("stu@mail.com")
//                .firstName("Stu")
//                .lastName("Dent")
//                .phone("012")
//                .avatar("avatar.png")
//                .verified(true)
//                .build();
//    }
//
//    private Tutor buildTutor() {
//        return Tutor.builder()
//                .id("tutor")
//                .accountId("tutor-account")
//                .username("tutor")
//                .email("tutor@mail.com")
//                .firstName("Tu")
//                .lastName("Tor")
//                .phoneNumber("099")
//                .avatar("tutor.png")
//                .build();
//    }
//
//    private Session buildSession(Status status, LocalDateTime start) {
//        return Session.builder()
//                .id(SESSION_ID)
//                .name("Algebra")
//                .date(start.toLocalDate())
//                .startHour(start.toLocalTime())
//                .endHour(start.toLocalTime().plusHours(2))
//                .status(status)
//                .price(PRICE)
//                .subjectId("subject")
//                .tutorId("tutor")
//                .build();
//    }
//
//    private OrderItem buildOrderItem(com.vn.edufy.common.enums.orderitem.Status status) {
//        return OrderItem.builder()
//                .id(ORDER_ITEM_ID)
//                .orderId(ORDER_ID)
//                .sessionId(SESSION_ID)
//                .status(status)
//                .price(PRICE)
//                .build();
//    }
//
//    private RefundDTO buildRefundDTO() {
//        RefundDTO dto = new RefundDTO();
//        dto.setSessionId(SESSION_ID);
//        dto.setBankName("Bank");
//        dto.setAccountName("Account");
//        dto.setAccountNumber("123");
//        dto.setReason("Need refund");
//        dto.setAcqId("9704");
//        dto.setShortName("BK");
//        dto.setLogo("logo.png");
//        return dto;
//    }
//
//    private Refund buildRefund(com.vn.edufy.common.enums.refund.Status status) {
//        return Refund.builder()
//                .id("refund-id")
//                .studentId(STUDENT_ID)
//                .sessionId(SESSION_ID)
//                .orderItemId(ORDER_ITEM_ID)
//                .status(status)
//                .accountName("Account")
//                .accountNumber("123")
//                .bankName("Bank")
//                .amount(PRICE)
//                .reason("Need refund")
//                .build();
//    }
//
//    private Order buildOrder(com.vn.edufy.common.enums.order.Status status) {
//        return Order.builder()
//                .id(ORDER_ID)
//                .studentId(STUDENT_ID)
//                .status(status)
//                .totalAmount(PRICE)
//                .build();
//    }
//
//    private QrCodeDTO buildQrCode() {
//        QrCodeData data = new QrCodeData();
//        data.setQrCode("qr");
//        data.setQrDataURL("qr://data");
//        QrCodeDTO dto = new QrCodeDTO();
//        dto.setData(data);
//        dto.setCode("00");
//        dto.setDesc("ok");
//        return dto;
//    }
//
//    private RefundDecisionDTO buildDecision(com.vn.edufy.common.enums.refund.Status status) {
//        RefundDecisionDTO dto = new RefundDecisionDTO();
//        dto.setStatus(status);
//        dto.setReason("decision reason");
//        dto.setImages(List.of("img-1", "img-2"));
//        return dto;
//    }
//
//    @Nested
//    class CreateRefundRequestByStudentTests {
//
//        private void arrangeHappyPath(Status sessionStatus) {
//            mockCurrentStudent();
//            Student student = buildStudent();
//            Session session = buildSession(sessionStatus, LocalDateTime.now().plusDays(3));
//            OrderItem orderItem = buildOrderItem(com.vn.edufy.common.enums.orderitem.Status.COMPLETED);
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACCOUNT_ID)).thenReturn(student);
//            when(userTutorRepository.getUserById(anyString())).thenReturn(Optional.of(buildTutor()));
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(session);
//            when(orderItemRepository.findOrderItemBySessionId(SESSION_ID, STUDENT_USERNAME))
//                    .thenReturn(Optional.of(orderItem));
//            when(refundRepository.existsOrderItemIdAndStatusIn(eq(ORDER_ITEM_ID), anyList())).thenReturn(false);
//        }
//
//        @Test
//        void createRefundRequest_throwsWhenStudentNotFound() {
//            mockCurrentStudent();
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACCOUNT_ID)).thenReturn(null);
//
//            assertThrows(BusinessException.class, () -> refundService.createRefundRequestByStudent(buildRefundDTO()));
//        }
//
//        @Test
//        void createRefundRequest_throwsWhenSessionMissing() {
//            arrangeHappyPath(null);
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(null);
//
//            assertThrows(BusinessException.class, () -> refundService.createRefundRequestByStudent(buildRefundDTO()));
//        }
//
//        @Test
//        void createRefundRequest_blocksLateCancellationRequests() {
//            mockCurrentStudent();
//            Student student = buildStudent();
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACCOUNT_ID)).thenReturn(student);
//            Session session = buildSession(Status.PENDING, LocalDateTime.now().plusHours(5));
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(session);
//            when(orderItemRepository.findOrderItemBySessionId(anyString(), anyString()))
//                    .thenReturn(Optional.of(buildOrderItem(com.vn.edufy.common.enums.orderitem.Status.COMPLETED)));
//            when(refundRepository.existsOrderItemIdAndStatusIn(eq(ORDER_ITEM_ID), anyList())).thenReturn(false);
//
//            assertThrows(BusinessException.class, () -> refundService.createRefundRequestByStudent(buildRefundDTO()));
//        }
//
//        @Test
//        void createRefundRequest_requiresOrderItemForStudent() {
//            arrangeHappyPath(Status.PENDING);
//            when(orderItemRepository.findOrderItemBySessionId(SESSION_ID, STUDENT_USERNAME))
//                    .thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> refundService.createRefundRequestByStudent(buildRefundDTO()));
//        }
//
//        @Test
//        void createRefundRequest_disallowsExistingApprovedRefund() {
//            arrangeHappyPath(Status.PENDING);
//            when(refundRepository.existsOrderItemIdAndStatusIn(eq(ORDER_ITEM_ID), anyList()))
//                    .thenReturn(true);
//
//            assertThrows(BusinessException.class, () -> refundService.createRefundRequestByStudent(buildRefundDTO()));
//        }
//
//        @Test
//        void createRefundRequest_marksSessionCancelledWhenStatusNull() {
//            arrangeHappyPath(null);
//            Session session = buildSession(null, LocalDateTime.now().plusDays(3));
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(session);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            assertEquals(Status.CANCELLED_BY_STUDENT, session.getStatus());
//        }
//
//        @Test
//        void createRefundRequest_keepsTutorCancelledSessionsUntouched() {
//            arrangeHappyPath(Status.CANCELLED_BY_TUTOR);
//            Session session = buildSession(Status.CANCELLED_BY_TUTOR, LocalDateTime.now().plusDays(3));
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(session);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            assertEquals(Status.CANCELLED_BY_TUTOR, session.getStatus());
//        }
//
//        @Test
//        void createRefundRequest_switchesPendingSessionToCancelledByStudent() {
//            arrangeHappyPath(Status.PENDING);
//            Session session = buildSession(Status.PENDING, LocalDateTime.now().plusDays(3));
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(session);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            assertEquals(Status.CANCELLED_BY_STUDENT, session.getStatus());
//        }
//
//        @Test
//        void createRefundRequest_persistsRefundWithBankMetadata() {
//            arrangeHappyPath(Status.PENDING);
//            RefundDTO dto = buildRefundDTO();
//
//            refundService.createRefundRequestByStudent(dto);
//
//            ArgumentCaptor<Refund> captor = ArgumentCaptor.forClass(Refund.class);
//            verify(refundRepository).save(captor.capture());
//            Refund saved = captor.getValue();
//            assertEquals(dto.getBankName(), saved.getBankName());
//            assertEquals(dto.getAccountName(), saved.getAccountName());
//            assertEquals(dto.getAccountNumber(), saved.getAccountNumber());
//        }
//
//        @Test
//        void createRefundRequest_setsRefundAmountFromOrderItem() {
//            arrangeHappyPath(Status.PENDING);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            ArgumentCaptor<Refund> captor = ArgumentCaptor.forClass(Refund.class);
//            verify(refundRepository).save(captor.capture());
//            assertEquals(PRICE, captor.getValue().getAmount());
//        }
//
//        @Test
//        void createRefundRequest_propagatesReasonIntoRefund() {
//            arrangeHappyPath(Status.PENDING);
//            RefundDTO dto = buildRefundDTO();
//            dto.setReason("Complex issue");
//
//            refundService.createRefundRequestByStudent(dto);
//
//            ArgumentCaptor<Refund> captor = ArgumentCaptor.forClass(Refund.class);
//            verify(refundRepository).save(captor.capture());
//            assertEquals("Complex issue", captor.getValue().getReason());
//        }
//
//        @Test
//        void createRefundRequest_storesBankBranding() {
//            arrangeHappyPath(Status.PENDING);
//            RefundDTO dto = buildRefundDTO();
//            dto.setAcqId("9780");
//            dto.setShortName("NEW");
//            dto.setLogo("brand.png");
//
//            refundService.createRefundRequestByStudent(dto);
//
//            ArgumentCaptor<Refund> captor = ArgumentCaptor.forClass(Refund.class);
//            verify(refundRepository).save(captor.capture());
//            Refund saved = captor.getValue();
//            assertEquals("9780", saved.getBankBin());
//            assertEquals("NEW", saved.getShortName());
//            assertEquals("brand.png", saved.getLogo());
//        }
//
//        @Test
//        void createRefundRequest_savesSessionBeforeRefund() {
//            arrangeHappyPath(Status.PENDING);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            verify(sessionRepository).save(any(Session.class));
//            verify(refundRepository).save(any(Refund.class));
//        }
//
//        @Test
//        void createRefundRequest_usesCurrentUserAccountForLookup() {
//            arrangeHappyPath(Status.PENDING);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            verify(userStudentRepository).getUserByAccountId(STUDENT_ACCOUNT_ID);
//        }
//
//        @Test
//        void createRefundRequest_allowsDistinctSessionsSequentially() {
//            mockCurrentStudent();
//            Student student = buildStudent();
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACCOUNT_ID)).thenReturn(student);
//            Session firstSession = buildSession(Status.PENDING, LocalDateTime.now().plusDays(3));
//            Session secondSession = Session.builder().id("session-2").name("Geo")
//                    .date(LocalDate.now().plusDays(4))
//                    .startHour(LocalTime.NOON)
//                    .endHour(LocalTime.NOON.plusHours(2))
//                    .status(Status.PENDING)
//                    .price(PRICE)
//                    .subjectId("subject")
//                    .tutorId("tutor")
//                    .build();
//            OrderItem firstItem = buildOrderItem(com.vn.edufy.common.enums.orderitem.Status.COMPLETED);
//            OrderItem secondItem = OrderItem.builder()
//                    .id("order-item-2")
//                    .orderId("order-2")
//                    .sessionId("session-2")
//                    .status(com.vn.edufy.common.enums.orderitem.Status.COMPLETED)
//                    .price(PRICE)
//                    .build();
//            RefundDTO firstRequest = buildRefundDTO();
//            RefundDTO secondRequest = buildRefundDTO();
//            secondRequest.setSessionId("session-2");
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(firstSession);
//            when(sessionRepository.findSessionById("session-2")).thenReturn(secondSession);
//            when(orderItemRepository.findOrderItemBySessionId(SESSION_ID, STUDENT_USERNAME))
//                    .thenReturn(Optional.of(firstItem));
//            when(orderItemRepository.findOrderItemBySessionId("session-2", STUDENT_USERNAME))
//                    .thenReturn(Optional.of(secondItem));
//            when(refundRepository.existsOrderItemIdAndStatusIn(anyString(), anyList())).thenReturn(false);
//
//            refundService.createRefundRequestByStudent(firstRequest);
//            refundService.createRefundRequestByStudent(secondRequest);
//
//            verify(refundRepository, times(2)).save(any(Refund.class));
//        }
//
//        @Test
//        void createRefundRequest_checksExistingStatusesBeforeSaving() {
//            arrangeHappyPath(Status.PENDING);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            ArgumentCaptor<List<com.vn.edufy.common.enums.refund.Status>> captor = ArgumentCaptor.forClass(List.class);
//            verify(refundRepository).existsOrderItemIdAndStatusIn(eq(ORDER_ITEM_ID), captor.capture());
//            assertEquals(3, captor.getValue().size());
//        }
//
//        @Test
//        void createRefundRequest_handlesSessionAlreadyCancelledByStudent() {
//            arrangeHappyPath(Status.CANCELLED_BY_STUDENT);
//            Session session = buildSession(Status.CANCELLED_BY_STUDENT, LocalDateTime.now().plusDays(3));
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(session);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            assertEquals(Status.CANCELLED_BY_STUDENT, session.getStatus());
//        }
//
//        @Test
//        void createRefundRequest_usesOrderItemIdentifier() {
//            arrangeHappyPath(Status.PENDING);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            ArgumentCaptor<Refund> captor = ArgumentCaptor.forClass(Refund.class);
//            verify(refundRepository).save(captor.capture());
//            assertEquals(ORDER_ITEM_ID, captor.getValue().getOrderItemId());
//        }
//
//        @Test
//        void createRefundRequest_setsInitialRefundStatusToPending() {
//            arrangeHappyPath(Status.PENDING);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            ArgumentCaptor<Refund> captor = ArgumentCaptor.forClass(Refund.class);
//            verify(refundRepository).save(captor.capture());
//            assertEquals(com.vn.edufy.common.enums.refund.Status.PENDING, captor.getValue().getStatus());
//        }
//
//        @Test
//        void createRefundRequest_updatesSessionThroughRepository() {
//            arrangeHappyPath(Status.PENDING);
//            Session session = buildSession(Status.PENDING, LocalDateTime.now().plusDays(3));
//            when(sessionRepository.findSessionById(SESSION_ID)).thenReturn(session);
//
//            refundService.createRefundRequestByStudent(buildRefundDTO());
//
//            verify(sessionRepository).save(session);
//        }
//    }
//
//    @Nested
//    class ResponseRefundRequestTests {
//
//        private ResponseContext prepareResponseContext(com.vn.edufy.common.enums.refund.Status refundStatus,
//                                                       Status sessionStatus,
//                                                       com.vn.edufy.common.enums.orderitem.Status orderItemStatus,
//                                                       com.vn.edufy.common.enums.order.Status orderStatus) {
//            Refund refund = buildRefund(refundStatus);
//            Session session = buildSession(sessionStatus, LocalDateTime.now().plusDays(3));
//            OrderItem orderItem = buildOrderItem(orderItemStatus);
//            Order order = buildOrder(orderStatus);
//            when(refundRepository.findRefundById(refund.getId())).thenReturn(Optional.of(refund));
//            when(sessionRepository.findSessionById(refund.getSessionId())).thenReturn(session);
//            when(orderItemRepository.findOrderItemById(refund.getOrderItemId())).thenReturn(Optional.of(orderItem));
//            when(orderRepository.findByOrderId(orderItem.getOrderId())).thenReturn(Optional.of(order));
//            when(userStudentRepository.getUserById(order.getStudentId())).thenReturn(Optional.of(buildStudent()));
//            when(notificationRepository.save(any(Notification.class))).thenAnswer(invocation -> invocation.getArgument(0));
//            return new ResponseContext(refund, session, orderItem, order);
//        }
//
//        @Test
//        void responseRefundRequest_throwsWhenRefundMissing() {
//            when(refundRepository.findRefundById("missing")).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> refundService.responseRefundRequest("missing",
//                    buildDecision(com.vn.edufy.common.enums.refund.Status.REJECTED)));
//        }
//
//        @Test
//        void responseRefundRequest_throwsWhenTransitionNotAllowed() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            RefundDecisionDTO decision = buildDecision(com.vn.edufy.common.enums.refund.Status.COMPLETED);
//
//            assertThrows(BusinessException.class,
//                    () -> refundService.responseRefundRequest(ctx.refund().getId(), decision));
//        }
//
//        @Test
//        void responseRefundRequest_throwsWhenSessionMissing() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            when(sessionRepository.findSessionById(ctx.refund().getSessionId())).thenReturn(null);
//
//            assertThrows(BusinessException.class,
//                    () -> refundService.responseRefundRequest(ctx.refund().getId(), buildDecision(com.vn.edufy.common.enums.refund.Status.REJECTED)));
//        }
//
//        @Test
//        void responseRefundRequest_throwsWhenOrderItemMissing() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            when(orderItemRepository.findOrderItemById(ctx.refund().getOrderItemId())).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class,
//                    () -> refundService.responseRefundRequest(ctx.refund().getId(), buildDecision(com.vn.edufy.common.enums.refund.Status.REJECTED)));
//        }
//
//        @Test
//        void responseRefundRequest_throwsWhenOrderMissing() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            when(orderRepository.findByOrderId(ctx.orderItem().getOrderId())).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class,
//                    () -> refundService.responseRefundRequest(ctx.refund().getId(), buildDecision(com.vn.edufy.common.enums.refund.Status.REJECTED)));
//        }
//
//        @Test
//        void responseRefundRequest_rejectSetsRefundStatus() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            RefundDecisionDTO decision = buildDecision(com.vn.edufy.common.enums.refund.Status.REJECTED);
//
//            refundService.responseRefundRequest(ctx.refund().getId(), decision);
//
//            assertEquals(com.vn.edufy.common.enums.refund.Status.REJECTED, ctx.refund().getStatus());
//        }
//
//        @Test
//        void responseRefundRequest_rejectRestoresPendingStatus() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.CANCELLED_BY_STUDENT,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//
//            refundService.responseRefundRequest(ctx.refund().getId(), buildDecision(com.vn.edufy.common.enums.refund.Status.REJECTED));
//
//            assertEquals(Status.PENDING, ctx.session().getStatus());
//        }
//
//        @Test
//        void responseRefundRequest_rejectStoresReplyMessage() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            RefundDecisionDTO decision = buildDecision(com.vn.edufy.common.enums.refund.Status.REJECTED);
//            decision.setReason("Evidence insufficient");
//
//            refundService.responseRefundRequest(ctx.refund().getId(), decision);
//
//            assertEquals("Evidence insufficient", ctx.refund().getReply());
//        }
//
//        @Test
//        void responseRefundRequest_rejectPersistsEvidenceImages() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            RefundDecisionDTO decision = buildDecision(com.vn.edufy.common.enums.refund.Status.REJECTED);
//
//            refundService.responseRefundRequest(ctx.refund().getId(), decision);
//
//            verify(attachmentRepository).saveAll(argThat(list -> list.size() == 2 &&
//                    list.stream().allMatch(att -> att.getEntityType() == EntityType.REFUND)));
//        }
//
//        @Test
//        void responseRefundRequest_pendingPaymentUpdatesRefundStatus() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//
//            refundService.responseRefundRequest(ctx.refund().getId(),
//                    buildDecision(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT));
//
//            assertEquals(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT, ctx.refund().getStatus());
//        }
//
//        @Test
//        void responseRefundRequest_completedMarksOrderItemRefunded() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            when(orderItemRepository.findOrderItemByOrderId(ctx.order().getId()))
//                    .thenReturn(List.of(ctx.orderItem()));
//
//            refundService.responseRefundRequest(ctx.refund().getId(),
//                    buildDecision(com.vn.edufy.common.enums.refund.Status.COMPLETED));
//
//            assertEquals(com.vn.edufy.common.enums.orderitem.Status.REFUNDED, ctx.orderItem().getStatus());
//            verify(orderItemRepository).updateOrderItemStatus(ctx.orderItem().getOrderId(), com.vn.edufy.common.enums.orderitem.Status.REFUNDED);
//        }
//
//        @Test
//        void responseRefundRequest_completedClearsStudentCancellation() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT,
//                    Status.CANCELLED_BY_STUDENT,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            when(orderItemRepository.findOrderItemByOrderId(ctx.order().getId()))
//                    .thenReturn(List.of(ctx.orderItem()));
//
//            refundService.responseRefundRequest(ctx.refund().getId(),
//                    buildDecision(com.vn.edufy.common.enums.refund.Status.COMPLETED));
//
//            assertNull(ctx.session().getStatus());
//        }
//
//        @Test
//        void responseRefundRequest_completedConvertsTutorCancellationToCancelled() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT,
//                    Status.CANCELLED_BY_TUTOR,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            when(orderItemRepository.findOrderItemByOrderId(ctx.order().getId()))
//                    .thenReturn(List.of(ctx.orderItem()));
//
//            refundService.responseRefundRequest(ctx.refund().getId(),
//                    buildDecision(com.vn.edufy.common.enums.refund.Status.COMPLETED));
//
//            assertEquals(Status.CANCELLED, ctx.session().getStatus());
//        }
//
//        @Test
//        void responseRefundRequest_completedMarksOrderFullyRefunded() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            OrderItem another = OrderItem.builder()
//                    .id("another")
//                    .orderId(ctx.order().getId())
//                    .sessionId("other-session")
//                    .status(com.vn.edufy.common.enums.orderitem.Status.REFUNDED)
//                    .price(PRICE)
//                    .build();
//            when(orderItemRepository.findOrderItemByOrderId(ctx.order().getId()))
//                    .thenReturn(List.of(ctx.orderItem(), another));
//
//            refundService.responseRefundRequest(ctx.refund().getId(),
//                    buildDecision(com.vn.edufy.common.enums.refund.Status.COMPLETED));
//
//            assertEquals(com.vn.edufy.common.enums.order.Status.REFUNDED, ctx.order().getStatus());
//        }
//
//        @Test
//        void responseRefundRequest_completedMarksOrderPartiallyRefunded() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            OrderItem another = OrderItem.builder()
//                    .id("another")
//                    .orderId(ctx.order().getId())
//                    .sessionId("other-session")
//                    .status(com.vn.edufy.common.enums.orderitem.Status.COMPLETED)
//                    .price(PRICE)
//                    .build();
//            when(orderItemRepository.findOrderItemByOrderId(ctx.order().getId()))
//                    .thenReturn(List.of(ctx.orderItem(), another));
//
//            refundService.responseRefundRequest(ctx.refund().getId(),
//                    buildDecision(com.vn.edufy.common.enums.refund.Status.COMPLETED));
//
//            assertEquals(com.vn.edufy.common.enums.order.Status.PARTIALLY_REFUNDED, ctx.order().getStatus());
//        }
//
//        @Test
//        void responseRefundRequest_completedPersistsProofAttachments() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            when(orderItemRepository.findOrderItemByOrderId(ctx.order().getId()))
//                    .thenReturn(List.of(ctx.orderItem()));
//            RefundDecisionDTO decision = buildDecision(com.vn.edufy.common.enums.refund.Status.COMPLETED);
//
//            refundService.responseRefundRequest(ctx.refund().getId(), decision);
//
//            verify(attachmentRepository).saveAll(argThat(att -> att.size() == 2));
//        }
//
//        @Test
//        void responseRefundRequest_failedUpdatesStatus() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//
//            refundService.responseRefundRequest(ctx.refund().getId(),
//                    buildDecision(com.vn.edufy.common.enums.refund.Status.FAILED));
//
//            assertEquals(com.vn.edufy.common.enums.refund.Status.FAILED, ctx.refund().getStatus());
//        }
//
//        @Test
//        void responseRefundRequest_invalidDecisionStatusThrows() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            RefundDecisionDTO decision = new RefundDecisionDTO();
//            decision.setStatus(null);
//
//            assertThrows(BusinessException.class,
//                    () -> refundService.responseRefundRequest(ctx.refund().getId(), decision));
//        }
//
//        @Test
//        void responseRefundRequest_pendingDecisionWithoutImagesSkipsAttachmentSave() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            RefundDecisionDTO decision = buildDecision(com.vn.edufy.common.enums.refund.Status.REJECTED);
//            decision.setImages(null);
//
//            refundService.responseRefundRequest(ctx.refund().getId(), decision);
//
//            verify(attachmentRepository, never()).saveAll(anyList());
//        }
//
//        @Test
//        void responseRefundRequest_completedUpdatesOrderRecord() {
//            ResponseContext ctx = prepareResponseContext(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT,
//                    Status.PENDING,
//                    com.vn.edufy.common.enums.orderitem.Status.COMPLETED,
//                    com.vn.edufy.common.enums.order.Status.PAID);
//            when(orderItemRepository.findOrderItemByOrderId(ctx.order().getId()))
//                    .thenReturn(List.of(ctx.orderItem()));
//
//            refundService.responseRefundRequest(ctx.refund().getId(),
//                    buildDecision(com.vn.edufy.common.enums.refund.Status.COMPLETED));
//
//            verify(orderRepository).save(ctx.order());
//        }
//    }
//
//    private record ResponseContext(Refund refund, Session session, OrderItem orderItem, Order order) {}
//
//    @Nested
//    class GetRefundDetailTests {
//
//        private DetailContext prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status orderItemStatus,
//                                                   Status sessionStatus) {
//            Refund refund = buildRefund(com.vn.edufy.common.enums.refund.Status.PENDING);
//            Session session = buildSession(sessionStatus, LocalDateTime.now().plusDays(2));
//            OrderItem orderItem = buildOrderItem(orderItemStatus);
//            Student student = buildStudent();
//            when(refundRepository.findRefundById(refund.getId())).thenReturn(Optional.of(refund));
//            when(sessionRepository.findSessionById(refund.getSessionId())).thenReturn(session);
//            when(orderItemRepository.findOrderItemById(refund.getOrderItemId())).thenReturn(Optional.of(orderItem));
//            when(userStudentRepository.getUserById(refund.getStudentId())).thenReturn(Optional.of(student));
//            when(qrCodeRepository.generateDepositQrCode(refund)).thenReturn(buildQrCode());
//            return new DetailContext(refund, session, orderItem, student);
//        }
//
//        @Test
//        void getRefundDetail_throwsWhenRefundMissing() {
//            when(refundRepository.findRefundById("unknown")).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> refundService.getRefundDetail("unknown"));
//        }
//
//        @Test
//        void getRefundDetail_throwsWhenSessionMissing() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//            when(sessionRepository.findSessionById(ctx.refund().getSessionId())).thenReturn(null);
//
//            assertThrows(BusinessException.class, () -> refundService.getRefundDetail(ctx.refund().getId()));
//        }
//
//        @Test
//        void getRefundDetail_throwsWhenOrderItemMissing() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//            when(orderItemRepository.findOrderItemById(ctx.refund().getOrderItemId())).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> refundService.getRefundDetail(ctx.refund().getId()));
//        }
//
//        @Test
//        void getRefundDetail_throwsWhenStudentMissing() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//            when(userStudentRepository.getUserById(ctx.refund().getStudentId())).thenReturn(Optional.empty());
//
//            assertThrows(BusinessException.class, () -> refundService.getRefundDetail(ctx.refund().getId()));
//        }
//
//        @Test
//        void getRefundDetail_mapsRefundInfoFields() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.refund().getAccountName(), detail.getRefund().getAccountName());
//            assertEquals(ctx.refund().getAccountNumber(), detail.getRefund().getAccountNumber());
//            assertEquals(ctx.refund().getBankName(), detail.getRefund().getBankName());
//        }
//
//        @Test
//        void getRefundDetail_mapsStudentInfoFields() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.student().getUsername(), detail.getStudent().getUsername());
//            assertEquals(ctx.student().getEmail(), detail.getStudent().getEmail());
//        }
//
//        @Test
//        void getRefundDetail_mapsSessionInfoFields() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.session().getName(), detail.getSession().getName());
//            assertEquals(ctx.session().getSubjectId(), detail.getSession().getSubjectId());
//        }
//
//        @Test
//        void getRefundDetail_mapsOrderItemInfoFields() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.orderItem().getId(), detail.getOrderItem().getId());
//            assertEquals(ctx.orderItem().getStatus(), detail.getOrderItem().getStatus());
//        }
//
//        @Test
//        void getRefundDetail_usesQrCodeDataUrl() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals("qr://data", detail.getRefund().getUrlQr());
//        }
//
//        @Test
//        void getRefundDetail_nullifiesDisplayStatusWhenOrderItemRefunded() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.REFUNDED, Status.CANCELLED_BY_STUDENT);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertNull(detail.getSession().getStatus());
//        }
//
//        @Test
//        void getRefundDetail_keepsCancelledDisplayWhenSessionCancelled() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.REFUNDED, Status.CANCELLED);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(Status.CANCELLED, detail.getSession().getStatus());
//        }
//
//        @Test
//        void getRefundDetail_keepsPendingStatusWhenOrderItemActive() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(Status.PENDING, detail.getSession().getStatus());
//        }
//
//        @Test
//        void getRefundDetail_propagatesShortName() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.refund().getShortName(), detail.getRefund().getShortName());
//        }
//
//        @Test
//        void getRefundDetail_propagatesLogo() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.refund().getLogo(), detail.getRefund().getLogo());
//        }
//
//        @Test
//        void getRefundDetail_propagatesReason() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.refund().getReason(), detail.getRefund().getReason());
//        }
//
//        @Test
//        void getRefundDetail_propagatesAmount() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.refund().getAmount(), detail.getRefund().getAmount());
//        }
//
//        @Test
//        void getRefundDetail_populatesSubjectAndTutor() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.session().getSubjectId(), detail.getSession().getSubjectId());
//            assertEquals(ctx.session().getTutorId(), detail.getSession().getTutorId());
//        }
//
//        @Test
//        void getRefundDetail_propagatesStudentVerificationFlag() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertTrue(detail.getStudent().isVerified());
//        }
//
//        @Test
//        void getRefundDetail_populatesSessionTiming() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.session().getStartHour(), detail.getSession().getStartHour());
//            assertEquals(ctx.session().getEndHour(), detail.getSession().getEndHour());
//        }
//
//        @Test
//        void getRefundDetail_includesOrderItemPrice() {
//            DetailContext ctx = prepareDetailContext(com.vn.edufy.common.enums.orderitem.Status.COMPLETED, Status.PENDING);
//
//            RefundDetailDTO detail = refundService.getRefundDetail(ctx.refund().getId());
//
//            assertEquals(ctx.orderItem().getPrice(), detail.getOrderItem().getPrice());
//        }
//
//    }
//
//    private record DetailContext(Refund refund, Session session, OrderItem orderItem, Student student) {}
//
//    @Nested
//    class GetRefundsByStudentTests {
//
//        private RefundSearchDTO buildSearchDTO() {
//            RefundSearchDTO dto = new RefundSearchDTO();
//            RefundFilterDTO filter = new RefundFilterDTO();
//            filter.setBankName("Bank");
//            dto.setFilter(filter);
//            dto.setPage(1);
//            dto.setSize(5);
//            dto.setSortBy("createdDate");
//            dto.setSortDir("desc");
//            return dto;
//        }
//
//        private Refund buildListRefund(String id, String sessionId, com.vn.edufy.common.enums.refund.Status status) {
//            return Refund.builder()
//                    .id(id)
//                    .sessionId(sessionId)
//                    .studentId(STUDENT_ID)
//                    .orderItemId(id + "-item")
//                    .bankName("Bank " + id)
//                    .accountName("Account " + id)
//                    .accountNumber("ACC" + id)
//                    .amount(BigDecimal.valueOf(100_000 + id.hashCode() % 1000))
//                    .reason("Reason " + id)
//                    .status(status)
//                    .shortName("SN" + id)
//                    .logo("logo-" + id + ".png")
//                    .reply("Reply " + id)
//                    .build();
//        }
//
//        private void mockStudent() {
//            mockCurrentStudent();
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACCOUNT_ID)).thenReturn(buildStudent());
//        }
//
//        @Test
//        void getRefundsByStudent_throwsWhenStudentNotFound() {
//            mockCurrentStudent();
//            when(userStudentRepository.getUserByAccountId(STUDENT_ACCOUNT_ID)).thenReturn(null);
//
//            assertThrows(BusinessException.class, () -> refundService.getRefundsByStudent(buildSearchDTO()));
//        }
//
//        @Test
//        void getRefundsByStudent_returnsEmptyPageWhenRepositoryEmpty() {
//            mockStudent();
//            RefundSearchDTO search = buildSearchDTO();
//            Pageable pageable = search.toPageable();
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(Page.empty(pageable));
//
//            Page<RefundListDTO> result = refundService.getRefundsByStudent(search);
//
//            assertTrue(result.isEmpty());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsRefundIdentifiers() {
//            mockStudent();
//            RefundSearchDTO search = buildSearchDTO();
//            Refund refund = buildListRefund("r1", "s1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            Page<RefundListDTO> result = refundService.getRefundsByStudent(search);
//
//            assertEquals("r1", result.getContent().get(0).getId());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsSessionIdentifiers() {
//            mockStudent();
//            Refund refund = buildListRefund("r2", "session-55", com.vn.edufy.common.enums.refund.Status.PENDING);
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            Page<RefundListDTO> result = refundService.getRefundsByStudent(buildSearchDTO());
//
//            assertEquals("session-55", result.getContent().get(0).getSessionId());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsAccountName() {
//            mockStudent();
//            Refund refund = buildListRefund("r3", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            refund.setAccountName("Primary Account");
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals("Primary Account", refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getAccountName());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsAccountNumber() {
//            mockStudent();
//            Refund refund = buildListRefund("r4", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            refund.setAccountNumber("123456");
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals("123456", refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getAccountNumber());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsAmount() {
//            mockStudent();
//            Refund refund = buildListRefund("r5", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            refund.setAmount(BigDecimal.valueOf(222_000));
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals(BigDecimal.valueOf(222_000), refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getAmount());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsReason() {
//            mockStudent();
//            Refund refund = buildListRefund("r6", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            refund.setReason("Mismatch schedule");
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals("Mismatch schedule", refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getReason());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsStatus() {
//            mockStudent();
//            Refund refund = buildListRefund("r7", "session-1", com.vn.edufy.common.enums.refund.Status.COMPLETED);
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals(com.vn.edufy.common.enums.refund.Status.COMPLETED,
//                    refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getStatus());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsBankName() {
//            mockStudent();
//            Refund refund = buildListRefund("r8", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            refund.setBankName("ACB");
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals("ACB", refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getBankName());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsShortName() {
//            mockStudent();
//            Refund refund = buildListRefund("r9", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            refund.setShortName("ACB");
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals("ACB", refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getShortName());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsLogo() {
//            mockStudent();
//            Refund refund = buildListRefund("r10", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            refund.setLogo("logo.svg");
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals("logo.svg", refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getLogo());
//        }
//
//        @Test
//        void getRefundsByStudent_mapsReply() {
//            mockStudent();
//            Refund refund = buildListRefund("r11", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            refund.setReply("Approved");
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals("Approved", refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getReply());
//        }
//
//        @Test
//        void getRefundsByStudent_usesStudentUsernameAsDisplayName() {
//            mockStudent();
//            Refund refund = buildListRefund("r12", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals(STUDENT_USERNAME, refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getStudentName());
//        }
//
//        @Test
//        void getRefundsByStudent_passesFilterToRepository() {
//            mockStudent();
//            RefundSearchDTO search = buildSearchDTO();
//            Refund refund = buildListRefund("r13", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            refundService.getRefundsByStudent(search);
//
//            ArgumentCaptor<RefundFilterDTO> captor = ArgumentCaptor.forClass(RefundFilterDTO.class);
//            verify(refundRepository).findRefundsByStudent(any(), captor.capture(), eq(STUDENT_ID));
//            assertEquals("Bank", captor.getValue().getBankName());
//        }
//
//        @Test
//        void getRefundsByStudent_passesPageableInformation() {
//            mockStudent();
//            RefundSearchDTO search = buildSearchDTO();
//            Refund refund = buildListRefund("r14", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            refundService.getRefundsByStudent(search);
//
//            ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
//            verify(refundRepository).findRefundsByStudent(captor.capture(), any(), eq(STUDENT_ID));
//            assertEquals(1, captor.getValue().getPageNumber());
//            assertEquals(5, captor.getValue().getPageSize());
//        }
//
//        @Test
//        void getRefundsByStudent_handlesNullFilter() {
//            mockStudent();
//            RefundSearchDTO search = new RefundSearchDTO();
//            search.setFilter(null);
//            Refund refund = buildListRefund("r15", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            refundService.getRefundsByStudent(search);
//
//            verify(refundRepository).findRefundsByStudent(any(), isNull(), eq(STUDENT_ID));
//        }
//
//        @Test
//        void getRefundsByStudent_mapsMultipleRefunds() {
//            mockStudent();
//            Refund r1 = buildListRefund("r16", "s1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            Refund r2 = buildListRefund("r17", "s2", com.vn.edufy.common.enums.refund.Status.COMPLETED);
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(r1, r2)));
//
//            Page<RefundListDTO> result = refundService.getRefundsByStudent(buildSearchDTO());
//
//            assertEquals(2, result.getContent().size());
//            assertEquals("s2", result.getContent().get(1).getSessionId());
//        }
//
//        @Test
//        void getRefundsByStudent_preservesReasonFormatting() {
//            mockStudent();
//            Refund refund = buildListRefund("r19", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            refund.setReason("   trimmed reason   ");
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID)))
//                    .thenReturn(new PageImpl<>(List.of(refund)));
//
//            assertEquals("   trimmed reason   ",
//                    refundService.getRefundsByStudent(buildSearchDTO()).getContent().get(0).getReason());
//        }
//
//        @Test
//        void getRefundsByStudent_usesRepositoryResultTotal() {
//            mockStudent();
//            Refund refund = buildListRefund("r20", "session-1", com.vn.edufy.common.enums.refund.Status.PENDING);
//            PageImpl<Refund> page = new PageImpl<>(List.of(refund), PageRequest.of(0, 10), 50);
//            when(refundRepository.findRefundsByStudent(any(), any(), eq(STUDENT_ID))).thenReturn(page);
//
//            Page<RefundListDTO> result = refundService.getRefundsByStudent(buildSearchDTO());
//
//            assertEquals(50, result.getTotalElements());
//        }
//    }
//
//    @Nested
//    class GetRefundsTests {
//
//        private RefundSearchDTO buildSearchDTO() {
//            RefundSearchDTO dto = new RefundSearchDTO();
//            RefundFilterDTO filter = new RefundFilterDTO();
//            filter.setStatus(com.vn.edufy.common.enums.refund.Status.PENDING);
//            dto.setFilter(filter);
//            dto.setPage(0);
//            dto.setSize(10);
//            return dto;
//        }
//
//        private Refund buildRefund(String id, String studentId, String sessionId) {
//            return Refund.builder()
//                    .id(id)
//                    .studentId(studentId)
//                    .sessionId(sessionId)
//                    .orderItemId(id + "-oi")
//                    .bankName("Bank" + id)
//                    .accountName("Account" + id)
//                    .accountNumber("Number" + id)
//                    .amount(BigDecimal.valueOf(100_000 + id.hashCode() % 1000))
//                    .reason("Reason " + id)
//                    .status(com.vn.edufy.common.enums.refund.Status.PENDING)
//                    .shortName("SN" + id)
//                    .logo("logo" + id)
//                    .build();
//        }
//
//        private void stubStudentMap(String studentId, String username) {
//            Student student = Student.builder()
//                    .id(studentId)
//                    .username(username)
//                    .build();
//            when(studentRepository.getStudentByIds(Set.of(studentId))).thenReturn(List.of(student));
//        }
//
//        @Test
//        void getRefunds_returnsEmptyWhenRepositoryEmpty() {
//            RefundSearchDTO dto = buildSearchDTO();
//            Pageable pageable = dto.toPageable();
//            when(refundRepository.findRefunds(any(), any())).thenReturn(Page.empty(pageable));
//
//            Page<RefundListDTO> result = refundService.getRefunds(dto);
//
//            assertTrue(result.isEmpty());
//        }
//
//        @Test
//        void getRefunds_mapsRefundIdentifiers() {
//            Refund refund = buildRefund("ar1", "stu1", "ses1");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu1", "stu.username");
//
//            Page<RefundListDTO> result = refundService.getRefunds(buildSearchDTO());
//
//            assertEquals("ar1", result.getContent().get(0).getId());
//        }
//
//        @Test
//        void getRefunds_mapsSessionIdentifier() {
//            Refund refund = buildRefund("ar2", "stu1", "ses99");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu1", "stu.username");
//
//            assertEquals("ses99", refundService.getRefunds(buildSearchDTO()).getContent().get(0).getSessionId());
//        }
//
//        @Test
//        void getRefunds_mapsStudentNamesFromRepository() {
//            Refund refund = buildRefund("ar3", "stu3", "ses1");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu3", "student-3");
//
//            assertEquals("student-3", refundService.getRefunds(buildSearchDTO()).getContent().get(0).getStudentName());
//        }
//
//        @Test
//        void getRefunds_handlesMissingStudentName() {
//            Refund refund = buildRefund("ar4", "stu4", "ses1");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            when(studentRepository.getStudentByIds(Set.of("stu4"))).thenReturn(List.of());
//
//            assertNull(refundService.getRefunds(buildSearchDTO()).getContent().get(0).getStudentName());
//        }
//
//        @Test
//        void getRefunds_mapsAccountName() {
//            Refund refund = buildRefund("ar5", "stu5", "ses1");
//            refund.setAccountName("Admin Account");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu5", "u5");
//
//            assertEquals("Admin Account", refundService.getRefunds(buildSearchDTO()).getContent().get(0).getAccountName());
//        }
//
//        @Test
//        void getRefunds_mapsAccountNumber() {
//            Refund refund = buildRefund("ar6", "stu6", "ses1");
//            refund.setAccountNumber("9988");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu6", "u6");
//
//            assertEquals("9988", refundService.getRefunds(buildSearchDTO()).getContent().get(0).getAccountNumber());
//        }
//
//        @Test
//        void getRefunds_mapsAmount() {
//            Refund refund = buildRefund("ar7", "stu7", "ses1");
//            refund.setAmount(BigDecimal.valueOf(999_999));
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu7", "u7");
//
//            assertEquals(BigDecimal.valueOf(999_999), refundService.getRefunds(buildSearchDTO()).getContent().get(0).getAmount());
//        }
//
//        @Test
//        void getRefunds_mapsReason() {
//            Refund refund = buildRefund("ar8", "stu8", "ses1");
//            refund.setReason("Teacher absent");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu8", "u8");
//
//            assertEquals("Teacher absent", refundService.getRefunds(buildSearchDTO()).getContent().get(0).getReason());
//        }
//
//        @Test
//        void getRefunds_mapsStatus() {
//            Refund refund = buildRefund("ar9", "stu9", "ses1");
//            refund.setStatus(com.vn.edufy.common.enums.refund.Status.COMPLETED);
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu9", "u9");
//
//            assertEquals(com.vn.edufy.common.enums.refund.Status.COMPLETED,
//                    refundService.getRefunds(buildSearchDTO()).getContent().get(0).getStatus());
//        }
//
//        @Test
//        void getRefunds_mapsBankName() {
//            Refund refund = buildRefund("ar10", "stu10", "ses1");
//            refund.setBankName("Vietcom");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu10", "u10");
//
//            assertEquals("Vietcom", refundService.getRefunds(buildSearchDTO()).getContent().get(0).getBankName());
//        }
//
//        @Test
//        void getRefunds_mapsShortName() {
//            Refund refund = buildRefund("ar11", "stu11", "ses1");
//            refund.setShortName("VCB");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu11", "u11");
//
//            assertEquals("VCB", refundService.getRefunds(buildSearchDTO()).getContent().get(0).getShortName());
//        }
//
//        @Test
//        void getRefunds_mapsLogo() {
//            Refund refund = buildRefund("ar12", "stu12", "ses1");
//            refund.setLogo("vcb.svg");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu12", "u12");
//
//            assertEquals("vcb.svg", refundService.getRefunds(buildSearchDTO()).getContent().get(0).getLogo());
//        }
//
//        @Test
//        void getRefunds_passesFilterToRepository() {
//            Refund refund = buildRefund("ar13", "stu13", "ses1");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu13", "u13");
//            RefundSearchDTO dto = buildSearchDTO();
//
//            refundService.getRefunds(dto);
//
//            ArgumentCaptor<RefundFilterDTO> captor = ArgumentCaptor.forClass(RefundFilterDTO.class);
//            verify(refundRepository).findRefunds(any(), captor.capture());
//            assertEquals(com.vn.edufy.common.enums.refund.Status.PENDING, captor.getValue().getStatus());
//        }
//
//        @Test
//        void getRefunds_passesPageableInformation() {
//            Refund refund = buildRefund("ar14", "stu14", "ses1");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu14", "u14");
//            RefundSearchDTO dto = buildSearchDTO();
//
//            refundService.getRefunds(dto);
//
//            ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
//            verify(refundRepository).findRefunds(captor.capture(), any());
//            assertEquals(0, captor.getValue().getPageNumber());
//            assertEquals(10, captor.getValue().getPageSize());
//        }
//
//        @Test
//        void getRefunds_fetchesStudentIdsFromResults() {
//            Refund refund = buildRefund("ar15", "stu15", "ses1");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu15", "u15");
//
//            refundService.getRefunds(buildSearchDTO());
//
//            verify(studentRepository).getStudentByIds(Set.of("stu15"));
//        }
//
//        @Test
//        void getRefunds_handlesMultipleEntries() {
//            Refund r1 = buildRefund("ar16", "stu16", "ses1");
//            Refund r2 = buildRefund("ar17", "stu17", "ses2");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(r1, r2)));
//            when(studentRepository.getStudentByIds(Set.of("stu16", "stu17"))).thenReturn(List.of(
//                    Student.builder().id("stu16").username("user16").build(),
//                    Student.builder().id("stu17").username("user17").build()
//            ));
//
//            Page<RefundListDTO> result = refundService.getRefunds(buildSearchDTO());
//
//            assertEquals(2, result.getContent().size());
//            assertEquals("user17", result.getContent().get(1).getStudentName());
//        }
//
//        @Test
//        void getRefunds_handlesNullFilter() {
//            Refund refund = buildRefund("ar18", "stu18", "ses1");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            stubStudentMap("stu18", "u18");
//            RefundSearchDTO dto = new RefundSearchDTO();
//            dto.setFilter(null);
//
//            refundService.getRefunds(dto);
//
//            verify(refundRepository).findRefunds(any(), isNull());
//        }
//
//        @Test
//        void getRefunds_preservesStudentIdWhenLookupMissing() {
//            Refund refund = buildRefund("ar19", "missing", "ses1");
//            when(refundRepository.findRefunds(any(), any())).thenReturn(new PageImpl<>(List.of(refund)));
//            when(studentRepository.getStudentByIds(Set.of("missing"))).thenReturn(List.of());
//
//            assertNull(refundService.getRefunds(buildSearchDTO()).getContent().get(0).getStudentName());
//        }
//
//        @Test
//        void getRefunds_respectsTotalElements() {
//            Refund refund = buildRefund("ar20", "stu20", "ses1");
//            PageImpl<Refund> page = new PageImpl<>(List.of(refund), PageRequest.of(0, 5), 40);
//            when(refundRepository.findRefunds(any(), any())).thenReturn(page);
//            stubStudentMap("stu20", "u20");
//
//            assertEquals(40, refundService.getRefunds(buildSearchDTO()).getTotalElements());
//        }
//    }
//}
