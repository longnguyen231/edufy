package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.*;
import com.vn.edufy.business.dto.notification.NotificationDTO;
import com.vn.edufy.business.dto.payment.PaymentRequestDTO;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
import com.vn.edufy.business.dto.session.*;
import com.vn.edufy.business.mapper.SessionMapper;
import com.vn.edufy.business.mapper.StudentMapper;
import com.vn.edufy.business.mapper.TutorMapper;
import com.vn.edufy.business.repository.*;
import com.vn.edufy.business.service.SessionService;
import com.vn.edufy.common.constant.SessionConstant;
import com.vn.edufy.common.constant.TransactionConstant;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.aws.UserEventType;
import com.vn.edufy.common.enums.aws.Variant;
import com.vn.edufy.common.enums.role.Role;
import com.vn.edufy.common.enums.session.Status;
import com.vn.edufy.common.enums.transaction.EntityType;
import com.vn.edufy.common.util.UserUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class SessionServiceImpl implements SessionService {

    private final SessionRepository sessionRepository;
    private final UserRepository<Student> userStudentRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository<Tutor> userTutorRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final TransactionRepository transactionRepository;
    private final NotificationRepository notificationRepository;
    private final TutorRepository tutorRepository;
    private final QrCodeRepository qrCodeRepository;
    private final NotificationKafkaProducerRepository notificationKafkaProducerRepository;
    private final AttachmentRepository attachmentRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final SessionMapper sessionMapper;
    private final StudentMapper studentMapper;
    private final TutorMapper tutorMapper;
    private final InteractionPublisher interactionPublisher;
    private final RecommendationCacheSupporter recommendationCacheSupporter;
    private final RecommendBookingRepository recommendBookingRepository;
    private final TutorPersonalizedRankingComponent tutorPersonalizedRankingComponent;
    private final AbRouter abRouter;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;

    @Override
    public List<SessionDTO> getMonthlySessionWithStatistic(Integer month, Integer year) {
        String accountId = UserUtil.getCurrentUserId();
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if (tutor == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy gia sư",
                    HttpStatus.NOT_FOUND
            );
        }
        LocalDate now = LocalDate.now();
        int finalMonth = (month == null) ? now.getMonthValue() : month;
        int finalYear  = (year == null)  ? now.getYear()       : year;
        List<Session> sessions = sessionRepository
                .findSessionsByMonthAndStatus(
                        tutor.getId(),
                        finalMonth,
                        finalYear,
                        Status.COMPLETED
                );
        Set<String> subjectIds = sessions.stream().map(Session::getSubjectId).collect(Collectors.toSet());
        List<Subject> subjects = subjectRepository.getSubjectByIds(subjectIds);
        Map<String, String> subjectMap = subjects.stream()
                .collect(Collectors.toMap(
                        Subject::getId,
                        Subject::getName
                ));
        return sessions.stream()
                .map(s -> SessionDTO.builder()
                        .id(s.getId())
                        .name(s.getName())
                        .date(s.getDate())
                        .startHour(s.getStartHour())
                        .endHour(s.getEndHour())
                        .status(s.getStatus())
                        .price(s.getPrice())
                        .subjectName(subjectMap.get(s.getSubjectId()))
                        .build()
                )
                .toList();
    }

    @Override
    public MonthlySessionStatisticDTO getMonthlySessionStatisticDTO(Integer month, Integer year) {
        String accountId = UserUtil.getCurrentUserId();
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if(tutor == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), "Không tìm thấy gia sư",
                    HttpStatus.NOT_FOUND);
        }
        LocalDate now = LocalDate.now();
        int finalMonth = (month == null) ? now.getMonthValue() : month;
        int finalYear  = (year == null)  ? now.getYear() : year;
        List<Session> sessions = sessionRepository.findSessionsByMonthAndStatus(tutor.getId(), finalMonth, finalYear, Status.COMPLETED);
        if (sessions.isEmpty()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Tháng này không có buổi học nào.",
                    HttpStatus.BAD_REQUEST
            );
        }
        BigDecimal totalAmount = sessions.stream()
                .map(Session::getPrice)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return MonthlySessionStatisticDTO.builder()
                .month(finalMonth)
                .year(finalYear)
                .totalSessions(sessions.size())
                .totalAmount(totalAmount)
                .build();
    }

    @Transactional
    public void processSessionsForDailyJob() {
        ZoneId VN_ZONE = ZoneId.of(DateTimeConstant.VIETNAM_ZONE);
        LocalDate currentDate = LocalDate.now(VN_ZONE);
        LocalTime currentTime = LocalTime.now(VN_ZONE);
        List<Status> targetStatuses = List.of(Status.PENDING, Status.CONFIRMED);
        List<Session> sessions = sessionRepository.findSessionByStatus(targetStatuses, currentDate, currentTime);
        if (sessions.isEmpty()) return;
        List<Session> pendingSessions = new ArrayList<>();
        List<Session> confirmedSessions = new ArrayList<>();
        List<Session> notPaidSessions = new ArrayList<>();
        for (Session s : sessions) {
            if (s.getStatus() == Status.PENDING) pendingSessions.add(s);
            else if (s.getStatus() == Status.CONFIRMED) confirmedSessions.add(s);
            else notPaidSessions.add(s);
        }
        if (!pendingSessions.isEmpty()) {
            pendingSessions.forEach(s -> s.setStatus(Status.CANCELLED_BY_TUTOR));
            sessionRepository.saveAll(pendingSessions);
        }
        if (!notPaidSessions.isEmpty()) {
            notPaidSessions.forEach(s -> s.setStatus(Status.CANCELLED));
            sessionRepository.saveAll(notPaidSessions);
        }
        if (!confirmedSessions.isEmpty()) {
            confirmedSessions.forEach(s -> s.setStatus(Status.CANCELLED_BY_TUTOR));
            sessionRepository.saveAll(confirmedSessions);
        }
        Set<String> studentIdSet = new HashSet<>();
        if (!pendingSessions.isEmpty()) {
            List<String> sessionIds = pendingSessions.stream().map(Session::getId).toList();
            studentIdSet.addAll(orderItemRepository.findLatestStudentIdsBySessionIds(sessionIds));
        }
        if (!confirmedSessions.isEmpty()) {
            List<String> sessionIds = confirmedSessions.stream().map(Session::getId).toList();
            studentIdSet.addAll(orderItemRepository.findLatestStudentIdsBySessionIds(sessionIds));
        }
        if (studentIdSet.isEmpty()) return;
        List<Student> students = userStudentRepository.getUsersByIds(new ArrayList<>(studentIdSet));
        if (students == null || students.isEmpty()) return;
        List<Notification> notifications = new ArrayList<>();
        List<NotificationDTO> dtos = new ArrayList<>();
        for (Student st : students) {
            Notification notification = Notification.builder()
                    .senderId("SYSTEM")
                    .senderRole("SYSTEM")
                    .receiverId(st.getAccountId())
                    .title("Thông báo từ hệ thống")
                    .message("Một hoặc nhiều buổi học của bạn đã bị huỷ. Vui lòng kiểm tra danh sách buổi học để biết chi tiết.")
                    .url("/sessions")
                    .entityType(com.vn.edufy.common.enums.notification.EntityType.SYSTEM_MESSAGE)
                    .entityId(st.getId())
                    .isRead(false)
                    .build();
            notifications.add(notification);
            NotificationDTO dto = NotificationDTO.builder()
                    .title(notification.getTitle())
                    .message(notification.getMessage())
                    .avatarSender(null)
                    .usernameSender("SYSTEM")
                    .url(notification.getUrl())
                    .isRead(false)
                    .receiverUsername(st.getUsername())
                    .receiverEmail(st.getEmail())
                    .build();
            dtos.add(dto);
        }
        List<Notification> saved = notificationRepository.saveAll(notifications);
        for (int i = 0; i < saved.size(); i++) {
            Notification savedNoti = saved.get(i);
            NotificationDTO dto = dtos.get(i);
            dto.setId(savedNoti.getId());
            dto.setCreatedAt(savedNoti.getCreatedDate());
            notificationKafkaProducerRepository.sendNotification(dto);
        }
    }



    @Override
    @Transactional
    public QrCodeDTO bookSession(BookSessionDTO dto, String sessionHeaderId) {
        Student student = userStudentRepository.getUserByAccountId(UserUtil.getCurrentUserId());
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy thông tin học viên",
                    HttpStatus.NOT_FOUND
            );
        }
        if(transactionRepository.existsPendingBookingForStudent(student.getId())) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Bạn đang có một đơn hàng đang chờ thanh toán. Vui lòng hoàn tất thanh toán hoặc đợi hết thời gian giữ chỗ trước khi đặt thêm buổi học.",
                    HttpStatus.CONFLICT
            );
        }
        List<Session> sessions = sessionRepository.findSessionByIds(dto.getSessionIds());
        if (sessions.isEmpty()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Không tìm thấy buổi học hợp lệ để đặt chỗ",
                    HttpStatus.BAD_REQUEST
            );
        }
        Set<LocalDate> dates = sessions.stream()
                .map(Session::getDate)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        List<Session> existingSessions = new ArrayList<>(
                sessionRepository.findByStudentAndDates(student.getId(), dates)
        );

        sessions.forEach(s -> {
            String baseInfo = String.format(
                    "Buổi \"%s\" ngày %s từ %s đến %s",
                    s.getName(),
                    s.getDate(),
                    s.getStartHour(),
                    s.getEndHour()
            );
            if(s.getStatus() == Status.HOLDING) {
                throw new BusinessException(
                        HttpStatus.CONFLICT.value(),
                        baseInfo + " hiện đang được người khác giữ chỗ. Vui lòng bỏ chọn buổi này hoặc thử lại sau ít phút.",
                        HttpStatus.CONFLICT
                );
            }
            if (s.getStatus() != null) {
                throw new BusinessException(
                        HttpStatus.CONFLICT.value(),
                        baseInfo + " đã được đặt trước đó. Vui lòng bỏ chọn buổi này trước khi đặt lại.",
                        HttpStatus.CONFLICT
                );
            }
            existingSessions.stream()
                    .filter(existing -> existing.getDate().equals(s.getDate()))
                    .forEach(existing -> {
                        boolean overlap = !s.getEndHour().isBefore(existing.getStartHour())
                                && !s.getStartHour().isAfter(existing.getEndHour());
                        if (overlap) {
                            String overlapInfo = String.format(
                                    "Buổi \"%s\" ngày %s từ %s đến %s trùng với một buổi học khác trong lịch của bạn.",
                                    s.getName(),
                                    s.getDate(),
                                    s.getStartHour(),
                                    s.getEndHour()
                            );
                            throw new BusinessException(
                                    HttpStatus.CONFLICT.value(),
                                    overlapInfo,
                                    HttpStatus.CONFLICT
                            );
                        }
                    });
            s.setStatus(Status.HOLDING);
            existingSessions.add(s);
        });
        BigDecimal totalAmount = sessions.stream()
                .map(Session::getPrice)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Order order = Order.builder()
                .studentId(student.getId())
                .status(com.vn.edufy.common.enums.order.Status.PENDING)
                .totalAmount(totalAmount)
                .build();
        Order persistedOrder = orderRepository.save(order);
        List<OrderItem> orderItems = sessions.stream()
                .map(session -> OrderItem.builder()
                        .orderId(persistedOrder.getId())
                        .sessionId(session.getId())
                        .price(session.getPrice())
                        .status(com.vn.edufy.common.enums.orderitem.Status.PENDING)
                        .build())
                .collect(Collectors.toList());
        orderItemRepository.saveAll(orderItems);
        String transactionCode = TransactionConstant.PREFIX_TRANSACTION_ID
                + UUID.randomUUID().toString().replace("-", "").toUpperCase();
        String message = String.format(
                "Thanh toán Edufy - Đơn hàng %s của học viên %s %s",
                persistedOrder.getId(),
                student.getFirstName(),
                student.getLastName()
        );
        Transaction transaction = Transaction.builder()
                .entityId(persistedOrder.getId())
                .entityType(EntityType.ORDER)
                .transactionCode(transactionCode)
                .message(message)
                .amount(totalAmount)
                .status(com.vn.edufy.common.enums.transaction.Status.PENDING)
                .expiresAt(Instant.now().plus(60, ChronoUnit.SECONDS))
                .build();
        Transaction savedTransaction = transactionRepository.save(transaction);
        QrCodeDTO qrCodeDTO = qrCodeRepository.generateDepositQrCode(savedTransaction);
        sessionRepository.saveAll(sessions);
        interactionPublisher.publish(student.getId(), sessions.get(0).getTutorId(), sessionHeaderId, UserEventType.ADD_TO_CART, null);
        Variant variant = abRouter.chooseVariant(student.getId());
        sessions.stream().findFirst().ifPresent(s -> {
            String recoId = recommendationCacheSupporter.resolveRecommendationId(sessionHeaderId);
            if (StringUtils.hasText(recoId)) {
                recommendBookingRepository.save(RecommendBooking.builder()
                        .userId(student.getId())
                        .variant(variant.name())
                        .campaignArn(tutorPersonalizedRankingComponent.resolvePrCampaignArn(student.getId()))
                        .recommendationId(recoId)
                        .itemId(s.getTutorId())
                        .sessionId(s.getId())
                        .orderId(persistedOrder.getId())
                        .build());
            }
        });
        long expiresInSeconds = Duration.between(Instant.now(), transaction.getExpiresAt()).getSeconds();
        qrCodeDTO.setExpiresIn(expiresInSeconds);
        return qrCodeDTO;
    }


    @Override
    public void create(CreateSessionDTO sessionDTO) {
        ZoneId VN_ZONE = ZoneId.of(DateTimeConstant.VIETNAM_ZONE);
        LocalDate todayVN = LocalDate.now(VN_ZONE);
        LocalTime nowVN = LocalTime.now(VN_ZONE);
        LocalTime earliest = LocalTime.of(7, 0);
        LocalTime latest   = LocalTime.of(22, 0);
        if (sessionDTO.getStartHour().isBefore(earliest)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Giờ bắt đầu phải từ 7:00 sáng",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (sessionDTO.getEndHour().isAfter(latest)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Giờ kết thúc không được sau 22:00 tối",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (!sessionDTO.getStartHour().isBefore(sessionDTO.getEndHour())) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Giờ bắt đầu phải sớm hơn giờ kết thúc",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (sessionDTO.getDate().isEqual(todayVN) &&
                sessionDTO.getStartHour().isBefore(nowVN)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Giờ bắt đầu không được nhỏ hơn thời điểm hiện tại",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (sessionDTO.getDate().isBefore(todayVN)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Ngày của buổi học không được nhỏ hơn ngày hiện tại",
                    HttpStatus.BAD_REQUEST
            );
        }
        LocalDate endOfWeekVN = todayVN.with(DayOfWeek.SUNDAY);
        if (sessionDTO.getDate().isAfter(endOfWeekVN)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Ngày buổi học phải nằm trong tuần hiện tại",
                    HttpStatus.BAD_REQUEST
            );
        }
        long minutesBetween = Duration.between(sessionDTO.getStartHour(), sessionDTO.getEndHour()).toMinutes();
        if (minutesBetween < SessionConstant.MIN_SESSION_DURATION_MINUTES) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Thời lượng buổi học phải ít nhất "
                            + SessionConstant.MIN_SESSION_DURATION_MINUTES + " phút.",
                    HttpStatus.BAD_REQUEST
            );
        }
        Tutor tutor = userTutorRepository.getUserByAccountId(sessionDTO.getAccountId());
        enforceWeeklySessionCap(tutor, sessionDTO.getDate());
        boolean overlap = sessionRepository.existsOverlappingSession(
                sessionDTO.getDate(),
                tutor.getId(),
                sessionDTO.getStartHour(),
                sessionDTO.getEndHour()
        );
        if (overlap) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Bạn đã có một buổi học khác trong khoảng thời gian này",
                    HttpStatus.CONFLICT
            );
        }
        Session session = sessionMapper.toSessionCreate(sessionDTO);
        session.setTutorId(tutor.getId());
        sessionRepository.save(session);
    }

    @Override
    @Transactional
    public void cancelledSession() {
        String accountId = UserUtil.getCurrentUserId();
        var student = userStudentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Account does not exist",
                    HttpStatus.NOT_FOUND
            );
        }
        Order order = orderRepository.findFirstByStudentId(student.getId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy gia sư",
                        HttpStatus.NOT_FOUND
                ));
        if(order.getStatus() == com.vn.edufy.common.enums.order.Status.CANCELLED) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Đơn hàng đã bị hủy, bạn không thể hủy",
                    HttpStatus.BAD_REQUEST
            );
        }
        List<OrderItem> orderItems = orderItemRepository.findOrderItemByOrderId(order.getId());
        Set<String> sessionIds = orderItems.stream()
                .map(OrderItem::getSessionId)
                .collect(Collectors.toSet());
        List<Session> sessions = sessionRepository.findSessionByIds(sessionIds);
        List<Transaction> transactions = transactionRepository.findByEntityId(order.getId(), EntityType.ORDER);
        order.setStatus(com.vn.edufy.common.enums.order.Status.CANCELLED);
        orderItems.forEach(orderItem -> orderItem.setStatus(com.vn.edufy.common.enums.orderitem.Status.CANCELLED));
        transactions.forEach(transaction -> {
            transaction.setStatus(com.vn.edufy.common.enums.transaction.Status.CANCELLED);
            transaction.setExpiresAt(null);
        });
        sessions.forEach(session -> session.setStatus(null));
        sessionRepository.saveAll(sessions);
        orderRepository.save(order);
        orderItemRepository.saveAll(orderItems);
        transactionRepository.saveAll(transactions);
    }

    @Override
    public Page<SessionDTO> findAllByAccountStudentId(SessionSearchDTO sessionSearchDTO) {
        String accountId = UserUtil.getCurrentUserId();
        var student = userStudentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Account does not exist",
                    HttpStatus.NOT_FOUND
            );
        }
        Pageable pageable = sessionSearchDTO.toPageable();
        Page<Session> sessions = sessionRepository.findSessionStudentById(
                pageable, sessionSearchDTO.getFilter(), student.getId()
        );
        if (sessions.isEmpty()) return Page.empty(pageable);
        Set<String> sessionIds = sessions.stream().map(Session::getId).collect(Collectors.toSet());
        Map<String, OrderItem> orderItemMap = orderItemRepository
                .findLatestOrderItemsBySessionIdsAndCreatedBy(sessionIds, student.getUsername())
                .stream()
                .collect(Collectors.toMap(OrderItem::getSessionId, oi -> oi));
        Map<String, String> subjectMap = subjectRepository
                .getSubjectByIds(
                        sessions.stream().map(Session::getSubjectId).collect(Collectors.toSet())
                )
                .stream()
                .collect(Collectors.toMap(Subject::getId, Subject::getName));
        List<SessionDTO> sessionDTOs = sessions.stream()
                .map(s -> {
                    OrderItem latestOrder = orderItemMap.get(s.getId());
                    Status displayStatus = s.getStatus();
                    if (latestOrder != null) {
                        var orderStatus = latestOrder.getStatus();
                        if (orderStatus == com.vn.edufy.common.enums.orderitem.Status.CANCELLED ||
                                orderStatus == com.vn.edufy.common.enums.orderitem.Status.REFUNDED) {
                            displayStatus = (s.getStatus() == Status.CANCELLED) ? Status.CANCELLED : null;
                        }
                    }
                    return SessionDTO.builder()
                            .id(s.getId())
                            .name(s.getName())
                            .date(s.getDate())
                            .startHour(s.getStartHour())
                            .endHour(s.getEndHour())
                            .price(s.getPrice())
                            .subjectName(subjectMap.get(s.getSubjectId()))
                            .status(displayStatus)
                            .build();
                })
                .collect(Collectors.toList());
        if (sessionSearchDTO.getFilter() != null &&
                sessionSearchDTO.getFilter().getStatus() != null) {
            Status filterStatus = sessionSearchDTO.getFilter().getStatus();
            sessionDTOs = sessionDTOs.stream()
                    .filter(dto -> dto.getStatus() == filterStatus)
                    .collect(Collectors.toList());
        }
        return new PageImpl<>(sessionDTOs, pageable, sessions.getTotalElements());
    }

    @Override
    public List<SessionSimpleDTO> findCancelledSessionsOfCurrentStudent() {
        String accountId = UserUtil.getCurrentUserId();
        var student = userStudentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Account does not exist",
                    HttpStatus.NOT_FOUND
            );
        }
        List<Session> sessions = sessionRepository.findSessionsWithRejectedOrNoRefundByStudentId(student.getId());
        if (sessions.isEmpty()) {
            return Collections.emptyList();
        }
        return sessions.stream()
                .map(s -> SessionSimpleDTO.builder()
                        .id(s.getId())
                        .name(s.getName())
                        .build())
                .toList();
    }

    private void enforceWeeklySessionCap(Tutor tutor, LocalDate sessionDate) {
        if (tutor == null || sessionDate == null) {
            return;
        }
        var currentSubscription = tutorSubscriptionRepository.findCurrentByTutorId(tutor.getId()).orElse(null);
        if (currentSubscription == null) {
            return;
        }
        Integer weeklyCap = currentSubscription.getWeeklySessionCapSnapshot();
        if (weeklyCap == null || weeklyCap <= 0) {
            return;
        }
        LocalDate startOfWeek = sessionDate.with(DayOfWeek.MONDAY);
        LocalDate endOfWeek = sessionDate.with(DayOfWeek.SUNDAY);
        Set<Status> excludedStatuses = Set.of(
                Status.CANCELLED,
                Status.CANCELLED_BY_STUDENT,
                Status.CANCELLED_BY_TUTOR
        );
        long weeklyCount = sessionRepository.countByTutorAndDateRangeExcludingStatuses(
                tutor.getId(),
                startOfWeek,
                endOfWeek,
                excludedStatuses
        );
        if (weeklyCount >= weeklyCap) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Bạn đã đạt số buổi tối đa trong tuần theo gói đăng ký",
                    HttpStatus.CONFLICT
            );
        }
    }

    private Page<SessionDTO> getSessionDTOS(Page<Session> sessions) {
        Set<String> subjectIds = sessions.getContent().stream()
                .filter(Objects::nonNull)
                .map(Session::getSubjectId)
                .collect(Collectors.toSet());
        var subjects = subjectRepository.getSubjectByIds(subjectIds);
        Map<String, String> subjectMap = subjects.stream()
                .collect(Collectors.toMap(
                        Subject::getId,
                        Subject::getName
                ));
        return sessions.map(s -> SessionDTO.builder()
                .id(s.getId())
                .name(s.getName())
                .date(s.getDate())
                .startHour(s.getStartHour())
                .endHour(s.getEndHour())
                .price(s.getPrice())
                .subjectName(subjectMap.get(s.getSubjectId()))
                .status(s.getStatus())
                .build());
    }

    @Override
    public Page<SessionDTO> findAllByAccountTutorId(SessionSearchDTO sessionSearchDTO) {
        String accountId = UserUtil.getCurrentUserId();
        var tutor = userTutorRepository.getUserByAccountId(accountId);
        if (tutor == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy gia sư",
                    HttpStatus.NOT_FOUND
            );
        }
        Pageable pageable = sessionSearchDTO.toPageable();
        Page<Session> sessions = sessionRepository.findSessionTutorById(pageable,sessionSearchDTO.getFilter(), tutor.getId());
        return getSessionDTOS(sessions);
    }

    @Override
    public Page<SessionDTO> findWeeklySessionsByTutorId(String tutorId, SessionTutorSearchDTO sessionSearchDTO) {
        userTutorRepository.getUserById(tutorId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy gia sư",
                        HttpStatus.NOT_FOUND
                ));
        Pageable pageable = sessionSearchDTO.toPageable();
        ZonedDateTime nowVN = ZonedDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        Instant now = nowVN.toInstant();
        Instant endOfWeek = nowVN
                .with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY))
                .with(LocalTime.MAX)
                .toInstant();
        Page<Session> sessions = sessionRepository.findWeeklySessionsByTutorId(
                pageable,
                sessionSearchDTO.getFilter(),
                tutorId,
                now,
                endOfWeek
        );
        return getSessionDTOS(sessions);
    }

    @Override
    public void editSession(String id, Status status) {
        var session = sessionRepository.findSessionById(id);
        if(session == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy buổi học",  HttpStatus.NOT_FOUND);
        }
        session.setStatus(status);
        sessionRepository.save(session);
    }

    @Override
    public void tutorEditSession(String id, TutorSessionUpdateDTO tutorSessionUpdateDTO) {
        Status status = tutorSessionUpdateDTO.getStatus();
        String accountId = UserUtil.getCurrentUserId();
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if(tutor == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy lịch học",
                    HttpStatus.NOT_FOUND
            );
        }
        if (!(status == Status.CONFIRMED
                || status == Status.CANCELLED_BY_TUTOR
                || status == Status.COMPLETED)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Gia sư chỉ có thể cập nhật buổi học với trạng thái: CONFIRMED, CANCELLED_BY_TUTOR hoặc COMPLETED.",
                    HttpStatus.BAD_REQUEST
            );
        }
        Session session = sessionRepository.findSessionByIDAndCreatedBy(id, tutor.getUsername())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy lịch học",
                        HttpStatus.NOT_FOUND
                ));
        if (session.getStatus() == Status.HOLDING) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Buổi học hiện đang được học viên giữ, bạn không thể chỉnh sửa vào lúc này.",
                    HttpStatus.CONFLICT
            );
        }
        if(session.getStatus() == null && status != Status.CANCELLED_BY_TUTOR) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học hiện chưa có ai đặt.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (session.getStatus() == Status.CANCELLED_BY_TUTOR) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đã bị bạn hủy trước đó. Chờ hệ thống xử lý.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if(session.getStatus() == Status.CANCELLED_BY_STUDENT) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đang bị học viên hủy. Chờ hệ thống xử lý.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if(session.getStatus() == Status.COMPLETED) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đã hoàn thành, không thể chỉnh sửa hoặc hủy.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if(session.getStatus() == Status.CANCELLED) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đã hủy, không thể chỉnh sửa hoặc hủy.",
                    HttpStatus.BAD_REQUEST
            );
        }
        LocalDateTime now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        LocalDateTime sessionStart =
                LocalDateTime.of(session.getDate(), session.getStartHour());
        LocalDateTime sessionEnd = LocalDateTime.of(session.getDate(), session.getEndHour());
        if (session.getStatus() != null
                && !now.isBefore(sessionStart)
                && (status == Status.CANCELLED_BY_TUTOR || status == Status.CONFIRMED)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đã bắt đầu hoặc đã qua, không thể hủy hoặc xác nhận.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (status == Status.CANCELLED_BY_TUTOR && session.getStatus() != null) {
            LocalDateTime cancelDeadline = sessionStart.minusHours(SessionConstant.CANCELLATION_LIMIT_HOURS);
            if (now.isAfter(cancelDeadline)) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Không thể hủy buổi học trong vòng "
                                + SessionConstant.CANCELLATION_LIMIT_HOURS
                                + " giờ trước khi bắt đầu.",
                        HttpStatus.BAD_REQUEST
                );
            }
        }
        if (session.getStatus() == Status.CONFIRMED && status == Status.CANCELLED_BY_TUTOR) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đã được xác nhận, không thể hủy.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (session.getStatus() == Status.CANCELLED_BY_TUTOR) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đã bị hủy bởi gia sư trước đó.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (status == Status.COMPLETED) {
            if (tutorSessionUpdateDTO.getImages() == null || tutorSessionUpdateDTO.getImages().isEmpty()) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Vui lòng tải lên ít nhất một ảnh khi hoàn thành buổi học.",
                        HttpStatus.BAD_REQUEST
                );
            }
            if (now.isBefore(sessionEnd)) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Chưa đến thời gian kết thúc buổi học nên không thể đánh dấu hoàn thành.",
                        HttpStatus.BAD_REQUEST
                );
            }
            List<Attachment> completionAttachments = tutorSessionUpdateDTO.getImages().stream()
                    .filter(image -> image != null && !image.isBlank())
                    .map(image -> Attachment.builder()
                            .url(image)
                            .entityId(session.getId())
                            .entityType(com.vn.edufy.common.enums.attachment.EntityType.SESSION)
                            .build())
                    .collect(Collectors.toList());
            if (!completionAttachments.isEmpty()) {
                attachmentRepository.saveAll(completionAttachments);
            }
        }
        if(status == Status.CANCELLED_BY_TUTOR && session.getStatus() == null) {
            status = Status.CANCELLED;
        }
        Student student = null;
        String studentId = orderItemRepository.findStudentIdBySessionId(session.getId())
                .orElse(null);
        if(studentId != null) {
            student = userStudentRepository.getUserById(studentId)
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Không tìm thấy thông tin học viên.",
                            HttpStatus.NOT_FOUND
                    ));
        }
        if(status == Status.COMPLETED && student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy thông tin học viên.",
                    HttpStatus.NOT_FOUND
            );
        }
        session.setStatus(
                status
        );
        sessionRepository.save(session);
        if(student != null) {
            Notification notification = Notification.builder()
                    .senderId(tutor.getId())
                    .senderRole(Role.TUTOR.name())
                    .receiverId(student.getAccountId())
                    .title(buildTitle(status))
                    .message(buildMessage(status))
                    .url("/sessions/" + session.getId())
                    .entityId(session.getId())
                    .entityType(com.vn.edufy.common.enums.notification.EntityType.TRANSACTION)
                    .isRead(false)
                    .build();
            var savedNotification = notificationRepository.save(notification);
            NotificationDTO socketMessage = NotificationDTO.builder()
                    .id(savedNotification.getId())
                    .title(notification.getTitle())
                    .message(notification.getMessage())
                    .avatarSender(tutor.getAvatar())
                    .usernameSender(tutor.getUsername())
                    .url(notification.getUrl())
                    .isRead(notification.isRead())
                    .createdAt(savedNotification.getCreatedDate())
                    .receiverUsername(student.getUsername())
                    .receiverEmail(student.getEmail())
                    .build();
            notificationKafkaProducerRepository.sendNotification(socketMessage);
        }
    }

    private String buildTitle(Status status) {
        return switch (status) {
            case CANCELLED_BY_TUTOR -> "Buổi học đã bị hủy";
            case CONFIRMED -> "Buổi học đã được xác nhận";
            case COMPLETED -> "Buổi học đã hoàn thành";
            default -> "Cập nhật buổi học";
        };
    }

    private String buildMessage(Status status) {
        return switch (status) {
            case CANCELLED_BY_TUTOR -> "Gia sư đã hủy buổi học của bạn.";
            case CONFIRMED -> "Gia sư đã xác nhận buổi học.";
            case COMPLETED -> "Buổi học của bạn đã được đánh dấu hoàn thành.";
            default -> "Buổi học của bạn đã được cập nhật.";
        };
    }


    @Override
    public void studentCancelSession(String id) {
        var session = sessionRepository.findSessionById(id);
        if (session == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy lịch học",
                    HttpStatus.NOT_FOUND
            );
        }
        LocalDateTime sessionStart = LocalDateTime.of(session.getDate(), session.getStartHour());
        LocalDateTime now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        if (!now.isBefore(sessionStart.minusHours(SessionConstant.CANCELLATION_LIMIT_HOURS))) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Không thể hủy buổi học trong vòng " + SessionConstant.CANCELLATION_LIMIT_HOURS +
                            " giờ trước khi bắt đầu.",
                    HttpStatus.BAD_REQUEST
            );
        }
        session.setStatus(null);
        sessionRepository.save(session);
    }

    @Override
    public SessionStudentDTO getSessionByIdOfStudent(String id) {
        String accountId = UserUtil.getCurrentUserId();
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if(tutor == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy lịch học",
                    HttpStatus.NOT_FOUND);
        }
        var session = sessionRepository.findSessionByIDAndCreatedBy(id, tutor.getUsername())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy lịch học",
                        HttpStatus.NOT_FOUND
                ));
        Student student = null;
        String studentId = orderItemRepository.findStudentIdBySessionId(session.getId()).orElse(null);
        if(session.getStatus() != null && studentId != null) {
            student = userStudentRepository.getUserById(studentId)
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Không tìm thấy học sinh",
                            HttpStatus.NOT_FOUND
                    ));
        }
        var subject = subjectRepository.findById(session.getSubjectId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy môn học",
                        HttpStatus.NOT_FOUND
                ));
        var result = sessionMapper.toSessionStudent(session);
        result.setStudent(studentMapper.from(student));
        result.setSubjectName(subject.getName());
        return result;
    }

    @Override
    public SessionTutorDTO getSessionTutorByIdOfTutor(String id) {
        String accountId = UserUtil.getCurrentUserId();
        Student student = userStudentRepository.getUserByAccountId(accountId);
        var session = sessionRepository.findSessionById(id);
        if (session == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy lịch học", HttpStatus.NOT_FOUND);
        }
        Status lastStatus = session.getStatus();
        OrderItem orderItem = orderItemRepository
                .findTopBySessionIdAndCreatedBy(session.getId(), student.getUsername())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                "Không tìm thấy lịch học", HttpStatus.NOT_FOUND));
        if (orderItem != null) {
            var orderStatus = orderItem.getStatus();
            if (orderStatus == com.vn.edufy.common.enums.orderitem.Status.REFUNDED
                    || orderStatus == com.vn.edufy.common.enums.orderitem.Status.CANCELLED) {
                lastStatus = (session.getStatus() == Status.CANCELLED) ? Status.CANCELLED : null;
            }
        }
        Tutor tutor = (session.getTutorId() != null)
                ? userTutorRepository.getUserById(session.getTutorId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(), "Tutor not found", HttpStatus.NOT_FOUND))
                : null;
        var subject = subjectRepository.findById(session.getSubjectId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(), "Subject not found", HttpStatus.NOT_FOUND));
        var result = sessionMapper.toSessionTutor(session);
        result.setTutor(tutorMapper.from(tutor));
        result.setSubjectName(subject.getName());
        result.setStatus(lastStatus);
        return result;
    }


    @Override
    @Transactional
    public void processDepositPayment(PaymentRequestDTO payment, String sessionHeaderId) {
        String transactionCode = payment.getDescription();
        if (transactionCode != null && !transactionCode.trim().isEmpty()) {
            transactionCode = transactionCode.trim().split("\\s+")[0];
        }
        Double rawAmount = payment.getAmount();
        if (rawAmount == null || rawAmount <= 0) {
            log.warn("Invalid amount from payment: {}", rawAmount);
            return;
        }
        BigDecimal amount = BigDecimal.valueOf(rawAmount);
        if (transactionCode == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Transaction code is missing in payment description",
                    HttpStatus.BAD_REQUEST
            );
        }
        transactionRepository.getTransactionForUpdateByTransactionCode(transactionCode).ifPresent(transaction -> {
            var order = orderRepository.findByOrderId(transaction.getEntityId())
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Order not found",
                            HttpStatus.NOT_FOUND
                    ));

            if(order.getStatus() == com.vn.edufy.common.enums.order.Status.CANCELLED) {
                throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                        "Đơn hàng của bạn đã bị hủy. Đã quá thời gian thanh toán",
                        HttpStatus.BAD_REQUEST);
            }

            var student = userStudentRepository.getUserById(order.getStudentId())
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Student not found",
                            HttpStatus.NOT_FOUND
                    ));
            List<OrderItem> orderItems = orderItemRepository.findOrderItemByOrderId(order.getId());
            Set<String> sessionIds = orderItems.stream().map(OrderItem::getSessionId).collect(Collectors.toSet());
            List<Session> sessions = sessionRepository.findSessionByIds(sessionIds);
            if (transaction.getStatus() != com.vn.edufy.common.enums.transaction.Status.PENDING) {
                if (transaction.getStatus() == com.vn.edufy.common.enums.transaction.Status.SUCCESS) {
                    log.info("Transaction {} already marked as SUCCESS, skipping activation", transaction.getId());
                    order.setStatus(com.vn.edufy.common.enums.order.Status.PAID);
                    orderRepository.save(order);
                    orderItems.forEach(item -> item.setStatus(com.vn.edufy.common.enums.orderitem.Status.COMPLETED));
                    sessions.forEach(session -> session.setStatus(Status.PENDING));
                    sessionRepository.saveAll(sessions);
                    orderItemRepository.saveAll(orderItems);
                }
                return;
            }
            var remainingAfter = getRemainingAfter(transaction, amount);
            if (remainingAfter.compareTo(BigDecimal.ZERO) < 0) {
                remainingAfter = BigDecimal.ZERO;
            }
            if (remainingAfter.compareTo(BigDecimal.ZERO) > 0) {
                transaction.setStatus(com.vn.edufy.common.enums.transaction.Status.PENDING);
                transactionRepository.save(transaction);
                return;
            }
            transaction.setStatus(com.vn.edufy.common.enums.transaction.Status.SUCCESS);
            transactionRepository.save(transaction);
            order.setStatus(com.vn.edufy.common.enums.order.Status.PAID);
            orderRepository.save(order);
            orderItems.forEach(item -> item.setStatus(com.vn.edufy.common.enums.orderitem.Status.COMPLETED));
            sessions.forEach(session -> session.setStatus(Status.PENDING));
            sessionRepository.saveAll(sessions);
            orderItemRepository.saveAll(orderItems);
            log.info("Transaction {} successfully processed for order {}", transaction.getId(), order.getId());
            interactionPublisher.publish(student.getId(),
                    sessions.get(0).getTutorId(),
                    sessionHeaderId,
                    UserEventType.PURCHASE,
                    amount);
            var payload = Map.of(
                    "status", "success",
                    "message", "Payment completed successfully"
            );
            messagingTemplate.convertAndSendToUser(student.getUsername(), "/queue/transaction", payload);
        });
    }


    private static BigDecimal getRemainingAfter(Transaction transaction, BigDecimal rawAmount) {
        BigDecimal remainingBefore = transaction.getAmount();
        if (remainingBefore == null) {
            throw new BusinessException(
                    HttpStatus.INTERNAL_SERVER_ERROR.value(),
                    "Transaction does not have a configured due amount",
                    HttpStatus.INTERNAL_SERVER_ERROR
            );
        }

        BigDecimal amountPaid = rawAmount.setScale(0, RoundingMode.HALF_UP);
        return remainingBefore.subtract(amountPaid);
    }

}
