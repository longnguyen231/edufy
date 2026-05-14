package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.*;
import com.vn.edufy.business.dto.notification.NotificationDTO;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
import com.vn.edufy.business.dto.refund.*;
import com.vn.edufy.business.repository.*;
import com.vn.edufy.business.service.RefundService;
import com.vn.edufy.common.constant.SessionConstant;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.enums.role.Role;
import com.vn.edufy.common.enums.session.Status;
import com.vn.edufy.common.util.UserUtil;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
@Slf4j
public class RefundServiceImpl implements RefundService {

    private final RefundRepository refundRepository;
    private final OrderItemRepository orderItemRepository;
    private final SessionRepository sessionRepository;
    private final OrderRepository orderRepository;
    private final UserRepository<Student> userStudentRepository;
    private final UserRepository<Tutor> userTutorRepository;
    private final AttachmentRepository attachmentRepository;
    private final StudentRepository studentRepository;
    private final QrCodeRepository qrCodeRepository;
    private final NotificationKafkaProducerRepository notificationKafkaProducerRepository;
    private final NotificationRepository notificationRepository;
    private final AdminRepository adminRepository;
    private final BankAccountRepository bankAccountRepository;
    private final TransactionRepository transactionRepository;
    private static final Map<com.vn.edufy.common.enums.refund.Status, Set<com.vn.edufy.common.enums.refund.Status>> REFUND_ALLOWED_TRANSITIONS = Map.of(
            com.vn.edufy.common.enums.refund.Status.PENDING, Set.of(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT, com.vn.edufy.common.enums.refund.Status.REJECTED),
            com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT, Set.of(com.vn.edufy.common.enums.refund.Status.COMPLETED, com.vn.edufy.common.enums.refund.Status.FAILED)
    );


    @Override
    @Transactional
    public void createRefundRequestByStudent(RefundDTO dto) {
        String accountId = UserUtil.getCurrentUserId();
        Student student = userStudentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy thông tin học viên",
                    HttpStatus.NOT_FOUND
            );
        }
        Session session = sessionRepository.findSessionById(dto.getSessionId());
        if (session == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy buổi học",
                    HttpStatus.NOT_FOUND
            );
        }
        Tutor tutor = userTutorRepository.getUserById(session.getTutorId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm gia sư",
                        HttpStatus.NOT_FOUND
                ));
        if(session.getStatus() == Status.CANCELLED) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đã bị hủy. Không thể tạo đơn",
                    HttpStatus.BAD_REQUEST);
        }
        if(session.getStatus() == Status.COMPLETED) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đã hoàn thành. Không thể tạo đơn",
                    HttpStatus.BAD_REQUEST);
        }
        LocalDateTime sessionStart = LocalDateTime.of(session.getDate(), session.getStartHour());
        LocalDateTime now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        LocalDateTime sessionEnd = LocalDateTime.of(session.getDate(), session.getEndHour());
        boolean beforeStart = now.isBefore(sessionStart);
        boolean isOngoing = !beforeStart && now.isBefore(sessionEnd);
        if (isOngoing && session.getStatus() != Status.PENDING) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Buổi học đã bắt đầu, không thể hủy.",
                    HttpStatus.BAD_REQUEST
            );
        }
        boolean ended = !now.isBefore(sessionEnd);
        if (!ended && beforeStart) {
            boolean canCancelBeforeStart =
                    now.isBefore(sessionStart.minusHours(SessionConstant.CANCELLATION_LIMIT_HOURS));
            if (session.getStatus() != Status.CANCELLED_BY_TUTOR && !canCancelBeforeStart) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Không thể yêu cầu hoàn tiền trong vòng " + SessionConstant.CANCELLATION_LIMIT_HOURS +
                                " giờ trước khi buổi học bắt đầu.",
                        HttpStatus.BAD_REQUEST
                );
            }
        } else if (ended) {
            if (session.getStatus() != Status.CANCELLED_BY_TUTOR && session.getStatus() != Status.PENDING) {
                LocalDateTime eligibleTime = sessionEnd.toLocalDate().plusDays(1).atStartOfDay();
                if (now.isBefore(eligibleTime)) {
                    throw new BusinessException(
                            HttpStatus.BAD_REQUEST.value(),
                            "Chưa thể yêu cầu hoàn tiền. Vui lòng chờ đến sau 00:00 ngày "
                                    + eligibleTime.toLocalDate()
                                    + " để xử lý.",
                            HttpStatus.BAD_REQUEST
                    );
                }
            }
        }

        OrderItem orderItem = orderItemRepository.findOrderItemBySessionId(session.getId(), student.getUsername())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy thông tin đơn hàng của buổi học",
                        HttpStatus.NOT_FOUND
                ));
        boolean isExistsOrderItem = refundRepository.existsOrderItemIdAndStatusIn(session.getId(), student.getId(),
                List.of(com.vn.edufy.common.enums.refund.Status.APPROVED, com.vn.edufy.common.enums.refund.Status.PENDING
                        , com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT));
        if (isExistsOrderItem) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Không thể yêu cầu hoàn tiền vì yêu cầu đã được duyệt hoặc đang chờ xử lý",
                    HttpStatus.BAD_REQUEST);
        }
        if(session.getStatus() == null) {
            session.setStatus(Status.CANCELLED_BY_STUDENT);
        }
        if(session.getStatus() == Status.CANCELLED_BY_TUTOR) {
            session.setStatus(Status.CANCELLED_BY_TUTOR);
        }
        if(session.getStatus() == Status.PENDING) {
            session.setStatus(Status.CANCELLED_BY_STUDENT);
        }
        if(session.getStatus() == Status.CONFIRMED) {
            session.setStatus(Status.CANCELLED_BY_STUDENT);
            session.setConfirm(true);
        }
        Refund refund = Refund.builder()
                .studentId(student.getId())
                .sessionId(session.getId())
                .orderItemId(orderItem.getId())
                .bankName(dto.getBankName())
                .accountName(dto.getAccountName())
                .accountNumber(dto.getAccountNumber())
                .amount(orderItem.getPrice())
                .reason(dto.getReason())
                .status(com.vn.edufy.common.enums.refund.Status.PENDING)
                .bankBin(dto.getAcqId())
                .shortName(dto.getShortName())
                .logo(dto.getLogo())
                .build();
        BankAccount studentBankAccount = bankAccountRepository.findFirstByEntityId(student.getId(), com.vn.edufy.common.enums.bank.EntityType.STUDENT).orElse(null);
        if(studentBankAccount == null) {
            studentBankAccount = BankAccount.builder()
                    .entityId(student.getId())
                    .entityType(com.vn.edufy.common.enums.bank.EntityType.STUDENT)
                    .bankName(refund.getBankName())
                    .accountName(refund.getAccountName())
                    .accountNumber(refund.getAccountNumber())
                    .bankBin(refund.getBankBin())
                    .shortName(refund.getShortName())
                    .logo(refund.getLogo())
                    .build();
        }
        else {
            studentBankAccount.setBankName(refund.getBankName());
            studentBankAccount.setAccountName(refund.getAccountName());
            studentBankAccount.setAccountNumber(refund.getAccountNumber());
            studentBankAccount.setBankBin(refund.getBankBin());
            studentBankAccount.setShortName(refund.getShortName());
            studentBankAccount.setLogo(refund.getLogo());
        }
        bankAccountRepository.save(studentBankAccount);
        sessionRepository.save(session);
        Refund refundSaved = refundRepository.save(refund);
        List<Admin> receivers = adminRepository.findByRoles(List.of("ADMIN", "FINANCE"));
        if (receivers == null || receivers.isEmpty()) return;
        List<NotificationDTO> dtos = receivers.stream()
                .map(admin -> buildRefundRequestNotification(refund, student, admin))
                .toList();
        List<Notification> entities = receivers.stream()
                .map(admin -> {
                    NotificationDTO dtoNoti = buildRefundRequestNotification(refund, student, admin);
                    return Notification.builder()
                            .senderId(student.getId())
                            .senderRole(Role.STUDENT.name())
                            .receiverId(admin.getAccountId())
                            .title(dtoNoti.getTitle())
                            .message(dtoNoti.getMessage())
                            .url(dtoNoti.getUrl())
                            .entityType(com.vn.edufy.common.enums.notification.EntityType.REFUND)
                            .entityId(refundSaved.getId())
                            .isRead(false)
                            .build();
                })
                .collect(Collectors.toList());
        List<Notification> savedList = notificationRepository.saveAll(entities);
        IntStream.range(0, savedList.size())
                .forEach(i -> {
                    Notification saved = savedList.get(i);
                    NotificationDTO dtoNoti = dtos.get(i);
                    dtoNoti.setId(saved.getId());
                    dtoNoti.setCreatedAt(saved.getCreatedDate());
                    notificationKafkaProducerRepository.sendNotification(dtoNoti);
                });
        NotificationDTO tutorDTO =
                buildRefundRequestNotificationForTutor(refundSaved, student, tutor);

        Notification tutorEntity = Notification.builder()
                .senderId(student.getId())
                .senderRole(Role.STUDENT.name())
                .receiverId(tutor.getAccountId())
                .title(tutorDTO.getTitle())
                .message(tutorDTO.getMessage())
                .url(tutorDTO.getUrl())
                .entityType(com.vn.edufy.common.enums.notification.EntityType.REFUND)
                .entityId(refundSaved.getId())
                .isRead(false)
                .build();

        Notification savedTutorNoti = notificationRepository.save(tutorEntity);

        tutorDTO.setId(savedTutorNoti.getId());
        tutorDTO.setCreatedAt(savedTutorNoti.getCreatedDate());

        notificationKafkaProducerRepository.sendNotification(tutorDTO);
    }
    private NotificationDTO buildRefundRequestNotificationForTutor(
            Refund refund,
            Student student,
            Tutor tutor
    ) {
        String title = "Học viên yêu cầu hoàn tiền";
        String message = "Học viên " + student.getUsername()
                + " vừa tạo yêu cầu hoàn tiền cho buổi học của bạn";
        String url = "/tutor/sessions/" + refund.getSessionId();
        return NotificationDTO.builder()
                .usernameSender(student.getUsername())
                .avatarSender(student.getAvatar())
                .receiverUsername(tutor.getUsername())
                .receiverEmail(tutor.getEmail())
                .title(title)
                .message(message)
                .url(url)
                .isRead(false)
                .isSendMail(false)
                .build();
    }


    private NotificationDTO buildRefundRequestNotification(
            Refund refund,
            Student student,
            Admin receiverAdmin
    ) {
        String title = "Có yêu cầu hoàn tiền mới";
        String message = "Học viên " + student.getUsername()
                + " vừa tạo yêu cầu hoàn tiền cho buổi học (sessionId: "
                + refund.getSessionId() + "). Vui lòng kiểm tra.";
        String url = "/admin/refunds";
        return NotificationDTO.builder()
                .usernameSender(student.getUsername())
                .avatarSender(student.getAvatar())
                .receiverUsername(receiverAdmin.getUsername())
                .receiverEmail(receiverAdmin.getEmail())
                .title(title)
                .message(message)
                .url(url)
                .isRead(false)
                .isSendMail(true)
                .build();
    }


    @Override
    @Transactional
    public void responseRefundRequest(String id, RefundDecisionDTO refundDecision) {
        if(refundDecision.getStatus() == com.vn.edufy.common.enums.refund.Status.REJECTED
                && refundDecision.getReason().isBlank()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Lý do không được để trống",
                    HttpStatus.BAD_REQUEST
            );
        }
        Refund refund = refundRepository.findRefundById(id)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy yêu cầu hoàn tiền",
                        HttpStatus.NOT_FOUND
                ));
        if (refundDecision.getStatus() == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Invalid refund status",
                    HttpStatus.BAD_REQUEST
            );
        }
        com.vn.edufy.common.enums.refund.Status currentStatus = refund.getStatus();
        Set<com.vn.edufy.common.enums.refund.Status> allowedStatuses = REFUND_ALLOWED_TRANSITIONS.getOrDefault(currentStatus, Set.of());
        if (!allowedStatuses.contains(refundDecision.getStatus())) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Không thể chuyển trạng thái từ " + currentStatus + " sang " + refundDecision.getStatus(),
                    HttpStatus.BAD_REQUEST
            );
        }
        Session session = sessionRepository.findSessionById(refund.getSessionId());
        if (session == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy lịch học",
                    HttpStatus.NOT_FOUND
            );
        }
        OrderItem orderItem = orderItemRepository.findOrderItemById(refund.getOrderItemId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Order Item not found",
                        HttpStatus.NOT_FOUND
                ));
        Transaction transaction = null;
        Order order = orderRepository.findByOrderId(orderItem.getOrderId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Order not found",
                        HttpStatus.NOT_FOUND
                ));
        List<Attachment> attachments = new ArrayList<>();
        switch(refundDecision.getStatus()) {
            case REJECTED -> {
                if (refundDecision.getReason() == null
                        || refundDecision.getReason().isBlank()) {
                    throw new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Lý do không được để trống",
                            HttpStatus.NOT_FOUND
                    );
                }
                refund.setStatus(com.vn.edufy.common.enums.refund.Status.REJECTED);
                if (session.getStatus() != Status.CANCELLED_BY_TUTOR) {
                    if (session.isConfirm()) {
                        session.setStatus(Status.CONFIRMED);
                        session.setConfirm(false);
                    } else {
                        session.setStatus(Status.PENDING);
                    }
                }
                refund.setReply(refundDecision.getReason());
                List<String> images = refundDecision.getImages();
                if (images != null && !images.isEmpty()) {
                    attachments = images.stream()
                            .map(img -> Attachment.builder()
                                    .url(img)
                                    .entityType(EntityType.REFUND)
                                    .entityId(refund.getId())
                                    .build())
                            .collect(Collectors.toList());
                }
            }
            case PENDING_PAYMENT -> refund.setStatus(com.vn.edufy.common.enums.refund.Status.PENDING_PAYMENT);
            case COMPLETED -> {
                if (refundDecision.getReason() != null
                        && !refundDecision.getReason().isBlank()) {
                    refund.setReply(refundDecision.getReason());
                }
                if(refundDecision.getImages() == null || refundDecision.getImages().isEmpty()) {
                    throw new BusinessException(
                            HttpStatus.BAD_REQUEST.value(),
                            "Ảnh bằng chứng không được để chống",
                            HttpStatus.BAD_REQUEST
                    );
                }
                transaction = Transaction.builder()
                        .message("Refund order")
                        .entityId(order.getId() + "-RF")
                        .entityType(com.vn.edufy.common.enums.transaction.EntityType.ORDER)
                        .transactionCode("RF-" + order.getId() + "-" + UUID.randomUUID().toString().substring(0, 8))
                        .amount(session.getPrice())
                        .status(com.vn.edufy.common.enums.transaction.Status.SUCCESS)
                        .expiresAt(null)
                        .build();
                refund.setStatus(com.vn.edufy.common.enums.refund.Status.COMPLETED);
                orderItem.setStatus(com.vn.edufy.common.enums.orderitem.Status.REFUNDED);
                orderItemRepository.updateOrderItemStatus(orderItem.getOrderId(), com.vn.edufy.common.enums.orderitem.Status.REFUNDED);
                if(session.getStatus() == Status.CANCELLED_BY_STUDENT) {
                    session.setStatus(null);
                }
                if(session.getStatus() == Status.CANCELLED_BY_TUTOR) {
                    session.setStatus(Status.CANCELLED);
                }
                List<OrderItem> orderItems = orderItemRepository.findOrderItemByOrderId(order.getId());
                boolean allRefunded = orderItems.stream()
                        .allMatch(oi -> oi.getStatus() == com.vn.edufy.common.enums.orderitem.Status.REFUNDED);
                if (allRefunded) {
                    order.setStatus(com.vn.edufy.common.enums.order.Status.REFUNDED);
                } else {
                    order.setStatus(com.vn.edufy.common.enums.order.Status.PARTIALLY_REFUNDED);
                }
                List<String> images = refundDecision.getImages();
                if (images != null && !images.isEmpty()) {
                    attachments = images.stream()
                            .map(img -> Attachment.builder()
                                    .url(img)
                                    .entityType(EntityType.REFUND)
                                    .entityId(refund.getId())
                                    .build())
                            .collect(Collectors.toList());
                }
            }
            case FAILED -> refund.setStatus(com.vn.edufy.common.enums.refund.Status.FAILED);
            default -> throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Invalid refund status",
                    HttpStatus.BAD_REQUEST
            );
        }
        if(!attachments.isEmpty()) {
            attachmentRepository.saveAll(attachments);
        }
        if(transaction != null) {
            transactionRepository.save(transaction);
        }
        refundRepository.save(refund);
        sessionRepository.save(session);
        orderItemRepository.save(orderItem);
        orderRepository.save(order);
        Student student = userStudentRepository
                .getUserById(order.getStudentId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy học viên",
                        HttpStatus.NOT_FOUND
                ));
        NotificationDTO notificationDTO = buildRefundNotification(refundDecision, student);
        Notification entity = Notification.builder()
                .senderId("SYSTEM")
                .senderRole("SYSTEM")
                .receiverId(student.getAccountId())
                .title(notificationDTO.getTitle())
                .message(notificationDTO.getMessage())
                .url(notificationDTO.getUrl())
                .entityType(com.vn.edufy.common.enums.notification.EntityType.REFUND)
                .entityId(refund.getId())
                .isRead(false)
                .build();
        Notification saved = notificationRepository.save(entity);
        notificationDTO.setId(saved.getId());
        notificationDTO.setCreatedAt(saved.getCreatedDate());
        notificationKafkaProducerRepository.sendNotification(notificationDTO);
    }

    private NotificationDTO buildRefundNotification(
            RefundDecisionDTO decision,
            Student student
    ) {
        String title;
        String message;
        String url = "/refunds";

        switch (decision.getStatus()) {
            case REJECTED -> {
                title = "Yêu cầu hoàn tiền bị từ chối";
                message = "Lý do từ chối: " + decision.getReason();
            }
            case PENDING_PAYMENT -> {
                title = "Yêu cầu hoàn tiền đã được chấp thuận";
                message = "Yêu cầu hoàn tiền của bạn đã được duyệt và đang chờ kế toán xử lý.";
            }
            case COMPLETED -> {
                title = "Hoàn tiền thành công";
                message = "Số tiền cho buổi học đã được hoàn lại vào tài khoản của bạn.";
            }
            case FAILED -> {
                title = "Hoàn tiền thất bại";
                message = "Có lỗi xảy ra trong quá trình hoàn tiền. Vui lòng liên hệ hỗ trợ.";
            }
            default -> throw new IllegalArgumentException("Invalid refund status");
        }
        return NotificationDTO.builder()
                .usernameSender("Hệ thống")
                .avatarSender(null)
                .receiverUsername(student.getUsername())
                .receiverEmail(student.getEmail())
                .title(title)
                .message(message)
                .url(url)
                .isRead(false)
                .build();
    }


    @Override
    public RefundDetailDTO getRefundDetail(String id) {
        Refund refund = refundRepository.findRefundById(id)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Refund request not found",
                        HttpStatus.NOT_FOUND
                ));
        Session session = sessionRepository.findSessionById(refund.getSessionId());
        if (session == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Session not found.",
                    HttpStatus.NOT_FOUND
            );
        }
        List<Attachment> attachments = attachmentRepository.findByEntityIdAndType(refund.getId(), EntityType.REFUND);
        OrderItem orderItem = orderItemRepository.findOrderItemById(refund.getOrderItemId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Order Item not found",
                        HttpStatus.NOT_FOUND
                ));
        Status displayStatus = session.getStatus();
        if(orderItem.getStatus() == com.vn.edufy.common.enums.orderitem.Status.REFUNDED
                || orderItem.getStatus() == com.vn.edufy.common.enums.orderitem.Status.CANCELLED) {
            displayStatus = (session.getStatus() == Status.CANCELLED) ? Status.CANCELLED : null;
        }
        Student student = userStudentRepository.getUserById(refund.getStudentId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Student not found",
                        HttpStatus.NOT_FOUND
                ));
        RefundDetailDTO.StudentInfo studentInfo = null;
        if (student != null) {
            studentInfo = RefundDetailDTO.StudentInfo.builder()
                    .id(student.getId())
                    .email(student.getEmail())
                    .username(student.getUsername())
                    .firstName(student.getFirstName())
                    .lastName(student.getLastName())
                    .avatar(student.getAvatar())
                    .phone(student.getPhone())
                    .dateOfBirth(student.getDateOfBirth())
                    .verified(student.isVerified())
                    .build();
        }
        QrCodeDTO qrCodeDTO = qrCodeRepository.generateDepositQrCode(refund);
        return RefundDetailDTO.builder()
                .refund(RefundDetailDTO.RefundInfo.builder()
                        .id(refund.getId())
                        .bankName(refund.getBankName())
                        .accountName(refund.getAccountName())
                        .accountNumber(refund.getAccountNumber())
                        .amount(refund.getAmount())
                        .reason(refund.getReason())
                        .status(refund.getStatus())
                        .urlQr(qrCodeDTO.getData().getQrDataURL())
                        .shortName(refund.getShortName())
                        .logo(refund.getLogo())
                        .urls(attachments.stream().map(Attachment::getUrl).collect(Collectors.toList()))
                        .build())
                .student(studentInfo)
                .session(RefundDetailDTO.SessionInfo.builder()
                        .id(session.getId())
                        .name(session.getName())
                        .date(session.getDate())
                        .startHour(session.getStartHour())
                        .endHour(session.getEndHour())
                        .status(displayStatus)
                        .price(session.getPrice())
                        .subjectId(session.getSubjectId())
                        .tutorId(session.getTutorId())
                        .build())
                .orderItem(RefundDetailDTO.OrderItemInfo.builder()
                        .id(orderItem.getId())
                        .status(orderItem.getStatus())
                        .price(orderItem.getPrice())
                        .build())
                .build();
    }

    @Override
    public Page<RefundListDTO> getRefundsByStudent(RefundSearchDTO refundSearchDTO) {
        String accountId = UserUtil.getCurrentUserId();
        Student student = userStudentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Student not found",
                    HttpStatus.NOT_FOUND
            );
        }
        Pageable pageable = refundSearchDTO.toPageable();
        var refunds = refundRepository.findRefundsByStudent(pageable, refundSearchDTO.getFilter(), student.getId());
        return refunds.map(r -> RefundListDTO.builder()
                .id(r.getId())
                .sessionId(r.getSessionId())
                .studentName(student.getUsername())
                .accountName(r.getAccountName())
                .accountNumber(r.getAccountNumber())
                .amount(r.getAmount())
                .reason(r.getReason())
                .status(r.getStatus())
                .bankName(r.getBankName())
                .shortName(r.getShortName())
                .logo(r.getLogo())
                .reply(r.getReply())
                .build());
    }

    @Override
    public Page<RefundListDTO> getRefunds(RefundSearchDTO refundSearchDTO) {
        Pageable pageable = refundSearchDTO.toPageable();
        var refunds = refundRepository.findRefunds(pageable, refundSearchDTO.getFilter());
        Set<String> studentIds = refunds.stream().map(Refund::getStudentId).collect(Collectors.toSet());
        var students = studentRepository.getStudentByIds(studentIds);
        Map<String, String> studentMap = students.stream().collect(Collectors.toMap(Student::getId, Student::getUsername));
        return refunds.map(r -> RefundListDTO.builder()
                .id(r.getId())
                .sessionId(r.getSessionId())
                .studentName(studentMap.get(r.getStudentId()))
                .accountName(r.getAccountName())
                .accountNumber(r.getAccountNumber())
                .amount(r.getAmount())
                .reason(r.getReason())
                .status(r.getStatus())
                .bankName(r.getBankName())
                .shortName(r.getShortName())
                .logo(r.getLogo())
                .build());
    }
    @Override
    public Page<RefundListDTO> getRefundsInTrash(RefundSearchDTO refundSearchDTO) {
        Pageable pageable = refundSearchDTO.toPageable();
        var refunds = refundRepository.findRefundsInTrash(pageable, refundSearchDTO.getFilter());
        Set<String> studentIds = refunds.stream().map(Refund::getStudentId).collect(Collectors.toSet());
        var students = studentRepository.getStudentByIds(studentIds);
        Map<String, String> studentMap = students.stream().collect(Collectors.toMap(Student::getId, Student::getUsername));
        return refunds.map(r -> RefundListDTO.builder()
                .id(r.getId())
                .sessionId(r.getSessionId())
                .studentName(studentMap.get(r.getStudentId()))
                .accountName(r.getAccountName())
                .accountNumber(r.getAccountNumber())
                .amount(r.getAmount())
                .reason(r.getReason())
                .status(r.getStatus())
                .bankName(r.getBankName())
                .shortName(r.getShortName())
                .logo(r.getLogo())
                .build());
    }
    @Override
    @Transactional
    public void softDelete(String id) {
        int updated = refundRepository.softDeleteById(id);
        if (updated == 0) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Refund not found",
                    HttpStatus.NOT_FOUND
            );
        }
    }

    @Override
    @Transactional
    public void restore(String id) {
        int updated = refundRepository.restoreById(id);
        if (updated == 0) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Refund not found",
                    HttpStatus.NOT_FOUND
            );
        }
    }

    @Override
    @Transactional
    public void hardDelete(String id) {
        int deleted = refundRepository.hardDelete(id);
        if (deleted == 0) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Refund not found",
                    HttpStatus.NOT_FOUND
            );
        }
    }
}
