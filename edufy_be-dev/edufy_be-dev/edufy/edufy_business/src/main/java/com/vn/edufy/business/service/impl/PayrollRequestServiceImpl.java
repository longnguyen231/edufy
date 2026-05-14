package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.*;
import com.vn.edufy.business.dto.notification.NotificationDTO;
import com.vn.edufy.business.dto.payroll.*;
import com.vn.edufy.business.dto.session.SessionSearchDTO;
import com.vn.edufy.business.repository.*;
import com.vn.edufy.business.service.PayrollRequestService;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.enums.payroll.PayrollStatus;
import com.vn.edufy.common.enums.role.Role;
import com.vn.edufy.common.enums.session.Status;
import com.vn.edufy.common.util.UserUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
@Slf4j
public class PayrollRequestServiceImpl implements PayrollRequestService {

    private final PayrollRequestRepository payrollRequestRepository;
    private final SessionRepository sessionRepository;
    private final UserRepository<Tutor> userTutorRepository;
    private final PayrollRequestDetailRepository payrollRequestDetailRepository;
    private final AttachmentRepository attachmentRepository;
    private final TutorRepository tutorRepository;
    private final QrCodeRepository qrCodeRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationKafkaProducerRepository notificationKafkaProducerRepository;
    private final AdminRepository adminRepository;
    private final UserRepository<Admin> userAdminRepository;
    private final BankAccountRepository bankAccountRepository;
    private final TransactionRepository transactionRepository;


    @Override
    @Transactional
    public void createRequest(CreatePayrollRequestDTO createPayrollRequestDTO) {
        int month = createPayrollRequestDTO.getMonth();
        int year = createPayrollRequestDTO.getYear();
        String tutorReason = createPayrollRequestDTO.getTutorReason();
        String accountId = UserUtil.getCurrentUserId();
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if (tutor == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Không tìm thấy thông tin gia sư",
                    HttpStatus.BAD_REQUEST
            );
        }
        List<Session> sessions = sessionRepository.findSessionsByMonthAndStatus(tutor.getId(), month, year, Status.COMPLETED);
        if(sessions.isEmpty()){
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Tháng này không có buổi học nào. Bạn không thể tạo",
                    HttpStatus.BAD_REQUEST
            );
        }
        PayrollRequest payrollRequest = payrollRequestRepository.findFirstByTutorIdAndMonthAndYearAndStatus(tutor.getId(), month
        ,year);
        if (payrollRequest != null) {
            PayrollStatus status = payrollRequest.getStatus();
            if (status == PayrollStatus.PENDING) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Đơn lương tháng này đang chờ duyệt, bạn không thể tạo mới.",
                        HttpStatus.BAD_REQUEST
                );
            }
            if(status == PayrollStatus.APPROVED) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Đơn lương tháng này đã chấp nhận, bạn không thể tạo mới.",
                        HttpStatus.BAD_REQUEST
                );
            }
        }
        if (sessions.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Không có buổi dạy nào trong tháng để tạo đơn",
                    HttpStatus.BAD_REQUEST);
        }
        BigDecimal total = sessions.stream()
                .map(Session::getPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        PayrollRequest request = PayrollRequest.builder()
                .tutorId(tutor.getId())
                .accountName(createPayrollRequestDTO.getAccountName())
                .accountNumber(createPayrollRequestDTO.getAccountNumber())
                .bankName(createPayrollRequestDTO.getBankName())
                .bankBin(createPayrollRequestDTO.getAcqId())
                .logo(createPayrollRequestDTO.getLogo())
                .shortName(createPayrollRequestDTO.getShortName())
                .month(month)
                .year(year)
                .totalAmount(total)
                .tutorReason(tutorReason)
                .status(PayrollStatus.PENDING)
                .build();
        PayrollRequest payrollRequestSaved = payrollRequestRepository.save(request);
        List<PayrollRequestDetail> details = sessions.stream()
                .map(s -> PayrollRequestDetail.builder()
                        .payrollRequestId(payrollRequestSaved.getId())
                        .sessionId(s.getId())
                        .amount(s.getPrice())
                        .build()
                )
                .collect(Collectors.toList());
        BankAccount tutorBankAccount = bankAccountRepository.findFirstByEntityId(tutor.getId(), com.vn.edufy.common.enums.bank.EntityType.TUTOR).orElse(null);
        if(tutorBankAccount == null) {
            tutorBankAccount = BankAccount.builder()
                    .entityId(tutor.getId())
                    .entityType(com.vn.edufy.common.enums.bank.EntityType.TUTOR)
                    .bankName(payrollRequestSaved.getBankName())
                    .accountName(payrollRequestSaved.getAccountName())
                    .accountNumber(payrollRequestSaved.getAccountNumber())
                    .bankBin(payrollRequestSaved.getBankBin())
                    .shortName(payrollRequestSaved.getShortName())
                    .logo(payrollRequestSaved.getLogo())
                    .build();
        }
        else {
            tutorBankAccount.setBankName(payrollRequestSaved.getBankName());
            tutorBankAccount.setAccountName(payrollRequestSaved.getAccountName());
            tutorBankAccount.setAccountNumber(payrollRequestSaved.getAccountNumber());
            tutorBankAccount.setBankBin(payrollRequestSaved.getBankBin());
            tutorBankAccount.setShortName(payrollRequestSaved.getShortName());
            tutorBankAccount.setLogo(payrollRequestSaved.getLogo());
        }
        bankAccountRepository.save(tutorBankAccount);
        payrollRequestDetailRepository.saveAll(details);
        List<Admin> admins = adminRepository.findByRoles(
                List.of(Role.ADMIN.name(), Role.FINANCE.name())
        );
        if(admins.isEmpty()) return;
        List<NotificationDTO> dtos = admins.stream()
                .map(admin -> buildRefundRequestNotification(tutor, admin))
                .toList();
        List<Notification> entities = admins.stream()
                .map(admin -> {
                    NotificationDTO dtoNoti = buildRefundRequestNotification(tutor, admin);
                    return Notification.builder()
                            .senderId(tutor.getId())
                            .senderRole(Role.TUTOR.name())
                            .receiverId(admin.getAccountId())
                            .title(dtoNoti.getTitle())
                            .message(dtoNoti.getMessage())
                            .url(dtoNoti.getUrl())
                            .entityType(com.vn.edufy.common.enums.notification.EntityType.SALARY_REQUEST)
                            .entityId(payrollRequestSaved.getId())
                            .isRead(false)
                            .build();
                })
                .collect(Collectors.toList());
        List<Notification> result = notificationRepository.saveAll(entities);
        IntStream.range(0, result.size())
                .forEach(i -> {
                    Notification saved = result.get(i);
                    NotificationDTO dtoNoti = dtos.get(i);
                    dtoNoti.setId(saved.getId());
                    dtoNoti.setCreatedAt(saved.getCreatedDate());
                    notificationKafkaProducerRepository.sendNotification(dtoNoti);
                });
    }

    private NotificationDTO buildRefundRequestNotification(
            Tutor tutor,
            Admin receiverAdmin
    ) {
        String title = "Có yêu cầu nhận lương";
        String message = "Gia sư " + tutor.getUsername()
                + " vừa tạo yêu cầu nhận lương";
        String url = "/admin/tutor-refunds";
        return NotificationDTO.builder()
                .usernameSender(tutor.getUsername())
                .avatarSender(tutor.getAvatar())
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
    public void editRequest(String id, EditPayrollRequestDTO editPayrollRequestDTO) {
        PayrollStatus status = editPayrollRequestDTO.getStatus();
        List<String> urls = editPayrollRequestDTO.getUrls();
        String adminReason = editPayrollRequestDTO.getAdminReason();
        if(status == PayrollStatus.REJECTED && adminReason.isBlank()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Lý do không được để trống",
                    HttpStatus.BAD_REQUEST
            );
        }
        if(status == PayrollStatus.COMPLETED && (editPayrollRequestDTO.getUrls() == null ||
                editPayrollRequestDTO.getUrls().isEmpty())) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Ảnh bằng chứng không được để trống",
                    HttpStatus.BAD_REQUEST
            );
        }
        PayrollRequest payrollRequest = payrollRequestRepository.findById(id);
        if (payrollRequest == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy đơn lương",
                    HttpStatus.NOT_FOUND
            );
        }
        if(payrollRequest.getStatus() == PayrollStatus.COMPLETED || payrollRequest.getStatus() == PayrollStatus.REJECTED) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Trạng thái đơn đã được xử lí, không thể đổi trạng thái",
                    HttpStatus.BAD_REQUEST);
        }
        if(payrollRequest.getStatus() == PayrollStatus.APPROVED && status == PayrollStatus.PENDING) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Đơn đã được duyệt, không thể chuyển về trạng thái chờ xử lí",
                    HttpStatus.BAD_REQUEST
            );
        }
        if(payrollRequest.getStatus() == PayrollStatus.APPROVED && status == PayrollStatus.REJECTED) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Đơn đã được duyệt, không thể chuyển sang trạng thái từ chối",
                    HttpStatus.BAD_REQUEST
            );
        }
        if(payrollRequest.getStatus() == PayrollStatus.PENDING && status == PayrollStatus.COMPLETED) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Trạng thái đơn không hợp lệ",
                    HttpStatus.BAD_REQUEST
            );
        }
        switch (status) {
            case REJECTED, COMPLETED -> {
                List<Attachment> attachments;
                if (urls != null && !urls.isEmpty()) {
                    attachments = urls.stream()
                            .map(img -> Attachment.builder()
                                    .url(img)
                                    .entityId(payrollRequest.getId())
                                    .entityType(EntityType.PAYROLL)
                                    .build())
                            .collect(Collectors.toList());
                    attachmentRepository.saveAll(attachments);
                }

                payrollRequest.setStatus(status);
                payrollRequest.setAdminReason(adminReason);
            }
            case APPROVED -> payrollRequest.setStatus(status);
        }
        if(status == PayrollStatus.COMPLETED) {
            Transaction transaction = Transaction.builder()
                    .message("Payroll")
                    .entityId(payrollRequest.getId() + "-RF")
                    .entityType(com.vn.edufy.common.enums.transaction.EntityType.PAYROLL_REQUEST)
                    .transactionCode("RF-" + payrollRequest.getId() + "-" + UUID.randomUUID().toString().substring(0, 8))
                    .amount(payrollRequest.getTotalAmount())
                    .status(com.vn.edufy.common.enums.transaction.Status.SUCCESS)
                    .expiresAt(null)
                    .build();
            transactionRepository.save(transaction);
        }
        PayrollRequest payrollRequestSaved = payrollRequestRepository.save(payrollRequest);
        Tutor tutor = userTutorRepository.getUserById(payrollRequestSaved.getTutorId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy gia sư"
                , HttpStatus.NOT_FOUND));
        String accountId = UserUtil.getCurrentUserId();
        Admin admin = userAdminRepository.getUserByAccountId(accountId);
        if(admin == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy admin"
                    , HttpStatus.NOT_FOUND);
        }
        saveAndSendPayrollNotification(payrollRequestSaved, tutor, admin);
    }

    private void saveAndSendPayrollNotification(PayrollRequest payrollRequest, Tutor tutor, Admin admin) {
        PayrollStatus status = payrollRequest.getStatus();
        String title;
        String message;
        String url;
        switch (status) {
            case APPROVED -> {
                title = "Đơn lương đã được duyệt";
                message = "Đơn lương tháng "
                        + payrollRequest.getMonth() + "/"
                        + payrollRequest.getYear()
                        + " của bạn đã được duyệt.";
                url = "/tutor/payroll/list";
            }

            case REJECTED -> {
                title = "Đơn lương bị từ chối";
                message = "Đơn lương tháng "
                        + payrollRequest.getMonth() + "/"
                        + payrollRequest.getYear()
                        + " bị từ chối. Lý do: "
                        + payrollRequest.getAdminReason();
                url = "/tutor/payroll/list";
            }
            case COMPLETED -> {
                title = "Đơn lương đã được thanh toán";
                message = "Đơn lương tháng "
                        + payrollRequest.getMonth() + "/"
                        + payrollRequest.getYear()
                        + " đã được thanh toán thành công.";
                url = "/tutor/payroll/list";
            }
            default -> {
                return;
            }
        }
        Notification notificationEntity = Notification.builder()
                .senderId(admin.getId())
                .senderRole(admin.getRole())
                .receiverId(tutor.getAccountId())
                .title(title)
                .message(message)
                .url(url)
                .entityType(com.vn.edufy.common.enums.notification.EntityType.SYSTEM_MESSAGE)
                .entityId(payrollRequest.getId())
                .isRead(false)
                .build();
        Notification savedEntity = notificationRepository.save(notificationEntity);
        NotificationDTO notificationDTO = NotificationDTO.builder()
                .usernameSender(admin.getUsername())
                .avatarSender(admin.getAvatar())
                .receiverUsername(tutor.getUsername())
                .receiverEmail(tutor.getEmail())
                .title(savedEntity.getTitle())
                .message(savedEntity.getMessage())
                .url(savedEntity.getUrl())
                .isRead(savedEntity.isRead())
                .isSendMail(true)
                .build();
        notificationKafkaProducerRepository.sendNotification(notificationDTO);
    }


    @Override
    public Page<PayrollRequestDTO> getRequests(PayrollRequestSearchDTO payrollRequestSearchDTO) {
        Pageable pageable = payrollRequestSearchDTO.toPageable();
        return payrollRequestRepository.findPayrollRequests(pageable, payrollRequestSearchDTO.getFilter())
                .map(this::toPayrollRequestDTO);
    }

    @Override
    public Page<PayrollRequestDTO> getRequestsInTrash(PayrollRequestSearchDTO payrollRequestSearchDTO) {
        Pageable pageable = payrollRequestSearchDTO.toPageable();
        return payrollRequestRepository.findPayrollRequestsInTrash(pageable, payrollRequestSearchDTO.getFilter())
                .map(this::toPayrollRequestDTO);
    }

    @Override
    public Page<PayrollRequestDTO> getTutorRequests(PayrollRequestSearchDTO payrollRequestSearchDTO) {
        String accountId = UserUtil.getCurrentUserId();
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if (tutor == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Không tìm thấy thông tin gia sư",
                    HttpStatus.BAD_REQUEST
            );
        }
        Pageable pageable = payrollRequestSearchDTO.toPageable();
        return payrollRequestRepository.findPayrollRequestsByTutor(pageable, payrollRequestSearchDTO.getFilter(), tutor.getId())
                .map(this::toPayrollRequestDTO);
    }

    @Override
    public Page<PayrollSessionDTO> getPayrollSessions(String payrollRequestId, SessionSearchDTO sessionSearchDTO) {
        PayrollRequest payrollRequest = payrollRequestRepository.findById(payrollRequestId);
        if (payrollRequest == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy đơn lương",
                    HttpStatus.NOT_FOUND
            );
        }
        List<PayrollRequestDetail> details = payrollRequestDetailRepository.findByPayrollRequestId(payrollRequestId);
        Pageable pageable = sessionSearchDTO.toPageable();
        if (details == null || details.isEmpty()) {
            return Page.empty(pageable);
        }
        Set<String> sessionIds = details.stream()
                .map(PayrollRequestDetail::getSessionId)
                .collect(Collectors.toSet());
        if (sessionIds.isEmpty()) {
            return Page.empty(pageable);
        }
        Page<Session> sessionsPage = sessionRepository.findPayrollSessions(pageable, sessionSearchDTO.getFilter(), sessionIds);
        Set<String> tutorIds = sessionsPage.getContent().stream()
                .map(Session::getTutorId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<String, Tutor> tutorMap = tutorIds.isEmpty()
                ? Map.of()
                : tutorRepository.getTutorByIds(tutorIds).stream()
                .collect(Collectors.toMap(Tutor::getId, Function.identity(), (existing, replacement) -> existing));
        return sessionsPage.map(session -> toPayrollSessionDTO(session, tutorMap.get(session.getTutorId())));
    }

    @Override
    public PayrollPaymentInfoDTO getPayrollPaymentInfo(String payrollRequestId) {
        PayrollRequest payrollRequest = payrollRequestRepository.findById(payrollRequestId);
        if (payrollRequest == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy đơn lương",
                    HttpStatus.NOT_FOUND
            );
        }
        var qrCode = qrCodeRepository.generateDepositQrCode(payrollRequest);
        return PayrollPaymentInfoDTO.builder()
                .accountName(payrollRequest.getAccountName())
                .accountNumber(payrollRequest.getAccountNumber())
                .bankName(payrollRequest.getBankName())
                .bankBin(payrollRequest.getBankBin())
                .shortName(payrollRequest.getShortName())
                .logo(payrollRequest.getLogo())
                .totalAmount(payrollRequest.getTotalAmount())
                .qrCode(qrCode)
                .build();
    }

    @Override
    public List<PayrollAttachmentDTO> getPayrollAttachment(String id) {
        List<Attachment> attachments = attachmentRepository.findByEntityIdAndType(id, EntityType.PAYROLL);
        return attachments.stream()
                .map(attachment -> PayrollAttachmentDTO.builder()
                        .urls(attachment.getUrl())
                        .build()).toList();
    }
    private PayrollRequestDTO toPayrollRequestDTO(PayrollRequest payrollRequest) {
        PayrollRequestDTO dto = new PayrollRequestDTO();
        dto.setId(payrollRequest.getId());
        dto.setMonth(payrollRequest.getMonth());
        dto.setYear(payrollRequest.getYear());
        dto.setBankName(payrollRequest.getBankName());
        dto.setAccountName(payrollRequest.getAccountName());
        dto.setAccountNumber(payrollRequest.getAccountNumber());
        dto.setBankBin(payrollRequest.getBankBin());
        dto.setShortName(payrollRequest.getShortName());
        dto.setLogo(payrollRequest.getLogo());
        dto.setTotalAmount(payrollRequest.getTotalAmount());
        dto.setStatus(payrollRequest.getStatus());
        dto.setTutorReason(payrollRequest.getTutorReason());
        dto.setAdminReason(payrollRequest.getAdminReason());
        return dto;
    }

    private PayrollSessionDTO toPayrollSessionDTO(Session session, Tutor tutor) {
        PayrollSessionDTO.TutorInfo tutorInfo = null;
        if (tutor != null) {
            tutorInfo = PayrollSessionDTO.TutorInfo.builder()
                    .id(tutor.getId())
                    .username(tutor.getUsername())
                    .avatar(tutor.getAvatar())
                    .build();
        }
        return PayrollSessionDTO.builder()
                .id(session.getId())
                .name(session.getName())
                .date(session.getDate())
                .startHour(session.getStartHour())
                .endHour(session.getEndHour())
                .price(session.getPrice())
                .status(session.getStatus())
                .tutor(tutorInfo)
                .build();
    }

    @Override
    @Transactional
    public void softDeleteById(String id) {
        int updated = payrollRequestRepository.softDeleteById(id);
        if (updated == 0) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Payroll request not found",
                    HttpStatus.NOT_FOUND
            );
        }
    }

    @Override
    @Transactional
    public void restoreById(String id) {
        int updated = payrollRequestRepository.restoreById(id);
        if (updated == 0) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Payroll request not found",
                    HttpStatus.NOT_FOUND
            );
        }
    }

    @Override
    @Transactional
    public void hardDeleteById(String id) {
        int deleted = payrollRequestRepository.hardDeleteById(id);
        if (deleted == 0) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Payroll request not found",
                    HttpStatus.NOT_FOUND
            );
        }
    }
}
