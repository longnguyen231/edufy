package com.vn.edufy.business.service.admin.impl;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.admin.AdminTransactionDetailDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminTransactionSearchCriteriaDTO;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.repository.OrderRepository;
import com.vn.edufy.business.repository.PayrollRequestRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.repository.admin.AdminTransactionReadRepository;
import com.vn.edufy.business.service.admin.AdminTransactionService;
import com.vn.edufy.common.enums.transaction.Status;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminTransactionServiceImpl implements AdminTransactionService {

    private final AdminTransactionReadRepository adminTransactionReadRepository;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;
    private final UserRepository<Tutor> tutorUserRepository;
    private final UserRepository<Student> studentUserRepository;
    private final OrderRepository orderRepository;
    private final PayrollRequestRepository payrollRequestRepository;
    private final ExcelExportPort excelExportPort;
    private static final int EXPORT_PAGE_SIZE = 2000;
    private static final int MAX_PAGE_SIZE = 200;
    private static final String TUTOR_SUBSCRIPTION = "TUTOR_SUBSCRIPTION";
    private static final String ORDER = "ORDER";
    private static final String PAYROLL_REQUEST = "PAYROLL_REQUEST";

    @Override
    public org.springframework.data.domain.Page<TransactionAdminSummaryDTO> searchTransactions(AdminTransactionSearchCriteriaDTO criteria) {
        AdminTransactionSearchCriteriaDTO working = normalizeCriteria(criteria);
        Pageable pageable = buildPageable(working);
        return adminTransactionReadRepository.searchTransactions(working, pageable)
                .map(model -> TransactionAdminSummaryDTO.builder()
                        .id(model.getId())
                        .transactionCode(model.getTransactionCode())
                        .entityId(model.getEntityId())
                        .entityType(model.getEntityType())
                        .amount(model.getAmount())
                        .status(model.getStatus())
                        .createdDate(model.getCreatedDate())
                        .build());
    }

    @Override
    public AdminTransactionDetailDTO getDetail(String id) {
        var model = adminTransactionReadRepository.getDetail(id);
        if (model == null) {
            return null;
        }

        var adminTransaction = AdminTransactionDetailDTO.builder()
                .id(model.getId())
                .transactionCode(model.getTransactionCode())
                .entityId(model.getEntityId())
                .entityType(model.getEntityType())
                .amount(model.getAmount())
                .status(model.getStatus())
                .createdDate(model.getCreatedDate())
                .note(model.getNote())
                .build();
        switch (model.getEntityType()) {
            case TUTOR_SUBSCRIPTION -> {
                AdminTransactionDetailDTO.Participant participant = mapParticipant(model.getEntityType(), model.getEntityId());
                adminTransaction.setPayer(participant);
            }
            case ORDER -> {
                if (model.getEntityId().contains("-RF")) {
                    AdminTransactionDetailDTO.Participant participant = mapParticipant(model.getEntityType(), model.getEntityId());
                    adminTransaction.setBeneficiary(participant);
                } else {
                    AdminTransactionDetailDTO.Participant participant = mapParticipant(model.getEntityType(), model.getEntityId());
                    adminTransaction.setPayer(participant);
                }
            }
            case PAYROLL_REQUEST -> {
                AdminTransactionDetailDTO.Participant participant = mapParticipant(model.getEntityType(), model.getEntityId());
                adminTransaction.setBeneficiary(participant);
            }
        }
        if (adminTransaction.getPayer() == null) {
            adminTransaction.setPayer(AdminTransactionDetailDTO.Participant.builder()
                    .name("Edufy System")
                    .email("N/A")
                    .phone("N/A")
                    .build());
        }
        else if (adminTransaction.getBeneficiary() == null) {
            adminTransaction.setBeneficiary(AdminTransactionDetailDTO.Participant.builder()
                    .name("Edufy System")
                    .email("N/A")
                    .phone("N/A")
                    .build());
        }
        return adminTransaction;
    }

    private AdminTransactionDetailDTO.Participant mapParticipant(String entityType, String entityId) {
        String id = entityId.contains("-RF") ? entityId.substring(0, entityId.indexOf("-RF")) : entityId;
        switch (entityType) {
            case TUTOR_SUBSCRIPTION -> {
                return tutorSubscriptionRepository.getTutorSubscriptionForUpdateById(id)
                        .flatMap(ts -> tutorUserRepository.getUserById(ts.getTutorId()))
                        .map(t -> AdminTransactionDetailDTO.Participant.builder()
                                .name(((t.getLastName() != null ? t.getLastName() : "") + " "
                                        + (t.getFirstName() != null ? t.getFirstName() : "")).trim())
                                .email(t.getEmail() != null ? t.getEmail() : "N/A")
                                .phone(t.getPhoneNumber() != null ? t.getPhoneNumber() : "N/A")
                                .build()
                        )
                        .orElse(null);
            }
            case PAYROLL_REQUEST -> {
                var pr = payrollRequestRepository.findById(id);
                if (pr != null) {
                    return tutorUserRepository.getUserById(pr.getTutorId()).map(t -> AdminTransactionDetailDTO.Participant.builder()
                            .name(((t.getLastName() != null ? t.getLastName() : "") + " "
                                    + (t.getFirstName() != null ? t.getFirstName() : "")).trim())
                            .email(t.getEmail() != null ? t.getEmail() : "N/A")
                            .phone(t.getPhoneNumber() != null ? t.getPhoneNumber() : "N/A")
                            .build()
                    ).orElse(null);
                }
            }
            case ORDER -> {
                return orderRepository.findByOrderId(id)
                        .flatMap(o -> studentUserRepository.getUserById(o.getStudentId()))
                        .map(s -> AdminTransactionDetailDTO.Participant.builder()
                                .name(((s.getLastName() != null ? s.getLastName() : "") + " "
                                        + (s.getFirstName() != null ? s.getFirstName() : "")).trim())
                                .email(s.getEmail() != null ? s.getEmail() : "N/A")
                                .phone(s.getPhone() != null ? s.getPhone() : "N/A")
                                .build()
                        )
                        .orElse(null);
            }
        }
        return null;
    }

    @Override
    public AdminTransactionDetailDTO confirmReceived(String id) {
        // admin-only acknowledgement: set status to SUCCESS if in pending/processing
        AdminTransactionDetailDTO detail = getDetail(id);
        if (detail == null) {
            return null;
        }
        if (Status.PENDING.name().equals(detail.getStatus()) || Status.PROCESSING.name().equals(detail.getStatus())) {
            adminTransactionReadRepository.updateStatus(id, Status.SUCCESS.name(), "ADMIN_CONFIRMED_RECEIVE");
            detail.setStatus(Status.SUCCESS.name());
        }
        return detail;
    }

    @Override
    public byte[] exportTransactions(AdminTransactionSearchCriteriaDTO criteria) {
        AdminTransactionSearchCriteriaDTO working = normalizeCriteria(criteria);
        java.util.List<java.util.List<Object>> rows = new java.util.ArrayList<>();
        int page = 0;
        Page<TransactionAdminSummaryDTO> result;
        do {
            working.setPage(page);
            working.setSize(EXPORT_PAGE_SIZE);
            result = searchTransactions(working);
            result.getContent().forEach(tx -> rows.add(java.util.List.of(
                    tx.getId(),
                    tx.getTransactionCode(),
                    tx.getEntityId(),
                    tx.getEntityType(),
                    tx.getAmount(),
                    tx.getStatus(),
                    tx.getCreatedDate()
            )));
            page++;
        } while (result.hasNext());

        var columns = java.util.List.of(
                ExcelExportPort.Column.builder().header("Transaction ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Code").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Entity ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Entity Type").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Amount").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                ExcelExportPort.Column.builder().header("Status").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Created Date").type(ExcelExportPort.ColumnType.DATE_TIME).build()
        );

        String period = buildPeriodLabel(working.getCreatedFrom(), working.getCreatedTo());
        return excelExportPort.exportRevenueReport(ExcelExportPort.ExcelExportRequest.builder()
                .fileName("transactions.xlsx")
                .sheetName("Transactions")
                .title("Báo cáo giao dịch")
                .companyName("Edufy")
                .reportPeriod(period)
                .columns(columns)
                .rows(new java.util.ArrayList<>(rows))
                .build());
    }

    private Pageable buildPageable(AdminTransactionSearchCriteriaDTO criteria) {
        int page = criteria.getPage() == null ? 0 : criteria.getPage();
        int size = criteria.getSize() == null ? 20 : criteria.getSize();
        Sort sort = parseSort(criteria.getSort());
        return PageRequest.of(page, size, sort);
    }

    private String buildPeriodLabel(java.time.LocalDateTime from, java.time.LocalDateTime to) {
        if (from == null && to == null) {
            return "Tất cả thời gian";
        }
        java.time.format.DateTimeFormatter fmt = java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
        String fromStr = from != null ? fmt.format(from) : "...";
        String toStr = to != null ? fmt.format(to) : "...";
        return fromStr + " - " + toStr;
    }

    private AdminTransactionSearchCriteriaDTO normalizeCriteria(AdminTransactionSearchCriteriaDTO criteria) {
        AdminTransactionSearchCriteriaDTO working = criteria != null ? criteria : new AdminTransactionSearchCriteriaDTO();
        if (working.getPage() == null || working.getPage() < 0) {
            working.setPage(0);
        }
        if (working.getSize() == null || working.getSize() < 1) {
            working.setSize(20);
        } else if (working.getSize() > MAX_PAGE_SIZE) {
            working.setSize(MAX_PAGE_SIZE);
        }
        return working;
    }

    private Sort parseSort(String sortParam) {
        if (sortParam == null || sortParam.isBlank()) {
            return Sort.unsorted();
        }
        String[] parts = sortParam.split(",");
        String property = parts[0].trim();
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, property));
    }
}
