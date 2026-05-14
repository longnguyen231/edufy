package com.vn.edufy.business.service.admin.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.Order;
import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.business.domain.Session;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.dto.admin.*;
import com.vn.edufy.business.dto.admin.SessionTimelineEventDTO;
import com.vn.edufy.business.dto.admin.command.AdminSessionNoteCommandDTO;
import com.vn.edufy.business.dto.admin.command.SessionStatusUpdateDomainCommandDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminSessionSearchCriteriaDTO;
import com.vn.edufy.business.mapper.AdminSessionReadMapper;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.OrderItemRepository;
import com.vn.edufy.business.repository.OrderRepository;
import com.vn.edufy.business.repository.SessionRepository;
import com.vn.edufy.business.repository.TransactionRepository;
import com.vn.edufy.business.repository.admin.AdminSessionNoteRepository;
import com.vn.edufy.business.repository.admin.AdminSessionReadRepository;
import com.vn.edufy.business.repository.admin.model.AdminSessionDetailReadModel;
import com.vn.edufy.business.service.admin.AdminSessionService;
import com.vn.edufy.business.service.domain.SessionLifecycleDomainService;
import com.vn.edufy.common.enums.attachment.EntityType;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class AdminSessionServiceImpl implements AdminSessionService {

    private final AdminSessionReadRepository adminSessionReadRepository;
    private final AdminSessionNoteRepository adminSessionNoteRepository;
    private final SessionLifecycleDomainService sessionLifecycleDomainService;
    private final SessionRepository sessionRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final TransactionRepository transactionRepository;
    private final AdminSessionReadMapper adminSessionReadMapper;
    private final AttachmentRepository attachmentRepository;
    private final ExcelExportPort excelExportPort;
    private static final Set<com.vn.edufy.common.enums.session.Status> COMPLETED_SESSION_STATUSES =
            Set.of(com.vn.edufy.common.enums.session.Status.COMPLETED);
    private static final int EXPORT_PAGE_SIZE = 2000;

    @Override
    public org.springframework.data.domain.Page<AdminSessionSummaryDTO> searchSessions(AdminSessionSearchCriteriaDTO criteria,
                                                                                      Integer page,
                                                                                      Integer size,
                                                                                      String sort) {
        Pageable pageable = buildPageable(criteria, page, size, sort);
        return adminSessionReadRepository.searchSessions(criteria, pageable)
                .map(adminSessionReadMapper::toSummary);
    }

    @Override
    public AdminSessionDetail getSessionDetail(String sessionId) {
        Optional<AdminSessionDetailReadModel> modelOpt = adminSessionReadRepository.getSessionDetail(sessionId);
        AdminSessionDetailReadModel model = modelOpt.orElseThrow(() -> new BusinessException(
                HttpStatus.NOT_FOUND.value(),
                "Không tìm thấy buổi học",
                HttpStatus.NOT_FOUND
        ));
        AdminSessionDetail detail = adminSessionReadMapper.toDetail(model);
        List<Attachment> attachments = attachmentRepository.findByEntityIdAndType(sessionId, EntityType.SESSION);
        detail.setAttachments(attachments);
        return detail;
    }

    @Override
    public List<SessionTimelineEventDTO> getSessionTimeline(String sessionId) {
        // Chưa có lưu lịch sử timeline cho admin; trả list rỗng để tránh 404/lỗi
        return Collections.emptyList();
    }

    @Override
    public AdminSessionDTO getSessionMetrics() {
        long total = sessionRepository.countAll();
        var upcomingStatuses = Set.of(
                com.vn.edufy.common.enums.session.Status.PENDING,
                com.vn.edufy.common.enums.session.Status.CONFIRMED,
                com.vn.edufy.common.enums.session.Status.HOLDING
        );
        var cancelledStatuses = Set.of(
                com.vn.edufy.common.enums.session.Status.CANCELLED,
                com.vn.edufy.common.enums.session.Status.CANCELLED_BY_STUDENT,
                com.vn.edufy.common.enums.session.Status.CANCELLED_BY_TUTOR
        );

        long upcoming = sessionRepository.countByStatuses(upcomingStatuses);
        long cancelled = sessionRepository.countByStatuses(cancelledStatuses);
        long completed = sessionRepository.countByStatuses(COMPLETED_SESSION_STATUSES);
        long confirmed = sessionRepository.countByConfirm(true);
        long unconfirmed = Math.max(0, total - confirmed);
        var completedStatuses = COMPLETED_SESSION_STATUSES;
        LocalDate today = LocalDate.now();
        LocalDate weekStart = today.with(DayOfWeek.MONDAY);
        LocalDate weekEnd = today.with(DayOfWeek.SUNDAY);
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = today.withDayOfMonth(today.lengthOfMonth());
        int currentQuarter = (today.getMonthValue() - 1) / 3;
        int quarterStartMonth = currentQuarter * 3 + 1;
        LocalDate quarterStart = LocalDate.of(today.getYear(), quarterStartMonth, 1);
        LocalDate quarterEnd = quarterStart.plusMonths(2).withDayOfMonth(quarterStart.plusMonths(2).lengthOfMonth());

        BigDecimal revenueThisWeek = sessionRepository.sumPriceByStatusesAndDateRange(completedStatuses, weekStart, weekEnd);
        BigDecimal revenueThisMonth = sessionRepository.sumPriceByStatusesAndDateRange(completedStatuses, monthStart, monthEnd);
        BigDecimal revenueThisQuarter = sessionRepository.sumPriceByStatusesAndDateRange(completedStatuses, quarterStart, quarterEnd);

        // Không có dữ liệu payout, tạm thời dùng số buổi completed như pending payout
        long tutorPayoutPending = completed;

        return AdminSessionDTO.builder()
                .totalSessions(total)
                .upcomingSessions(upcoming)
                .completedSessions(completed)
                .cancelledSessions(cancelled)
                .tutorPayoutPending(tutorPayoutPending)
                .confirmedSessions(confirmed)
                .unconfirmedSessions(unconfirmed)
                .revenueThisWeek(revenueThisWeek != null ? revenueThisWeek : BigDecimal.ZERO)
                .revenueThisMonth(revenueThisMonth != null ? revenueThisMonth : BigDecimal.ZERO)
                .revenueThisQuarter(revenueThisQuarter != null ? revenueThisQuarter : BigDecimal.ZERO)
                .build();
    }

    @Transactional
    @Override
    public void updateSessionStatus(SessionStatusUpdateDomainCommandDTO command) {
        Session session = sessionRepository.findSessionById(command.getSessionId());
        if (session == null) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Không tìm thấy buổi học",
                    HttpStatus.NOT_FOUND
            );
        }
        List<OrderItem> orderItems = orderItemRepository.findBySessionId(command.getSessionId());
        Order order = orderItems.isEmpty() ? null
                : orderRepository.findByOrderId(orderItems.get(0).getOrderId()).orElse(null);
        List<Transaction> transactions = List.of();
        sessionLifecycleDomainService.updateStatus(session, order, orderItems, transactions, command);
        sessionRepository.save(session);
        if (!orderItems.isEmpty()) {
            orderItemRepository.saveAll(orderItems);
        }
        if (order != null) {
            orderRepository.save(order);
        }
    }

    @Transactional
    @Override
    public AdminSessionNoteDTO addSessionNote(String sessionId, AdminSessionNoteCommandDTO command) {
        AdminSessionNoteDTO note = AdminSessionNoteDTO.builder()
                .sessionId(sessionId)
                .authorId(command.getCreatedBy())
                .authorName(null)
                .content(command.getContent())
                .build();
        return adminSessionNoteRepository.save(note);
    }

    @Override
    public List<AdminSessionNoteDTO> getSessionNotes(String sessionId) {
        return adminSessionNoteRepository.listBySessionId(sessionId);
    }

    @Transactional
    @Override
    public void deleteSessionNote(String noteId) {
        adminSessionNoteRepository.deleteById(noteId);
    }

    @Override
    public byte[] exportSessions(AdminSessionSearchCriteriaDTO criteria, Integer page, Integer size, String sort) {
        AdminSessionSearchCriteriaDTO working = criteria != null ? criteria : new AdminSessionSearchCriteriaDTO();
        List<List<Object>> rows = new java.util.ArrayList<>();
        // Always start from the first page for export to avoid skipping earlier pages when FE is paginated
        int pageIndex = 0;
        int pageSize = EXPORT_PAGE_SIZE;
        String sortParam = sort != null ? sort : working.getSort();
        org.springframework.data.domain.Page<AdminSessionSummaryDTO> result;
        do {
            result = searchSessions(working, pageIndex, pageSize, sortParam);
            result.getContent().forEach(s -> rows.add(List.of(
                    s.getId(),
                    s.getName(),
                    s.getTutorId(),
                    s.getTutorName(),
                    s.getStudentId(),
                    s.getStudentName(),
                    s.getSubjectName(),
                    s.getDate(),
                    s.getStartHour(),
                    s.getEndHour(),
                    s.getPrice(),
                    s.getStatus(),
                    s.getPaymentStatus(),
                    s.getOrderStatus(),
                    s.getCreatedDate(),
                    s.getLastModifiedDate()
            )));
            pageIndex++;
        } while (result.hasNext());

        List<ExcelExportPort.Column> columns = List.of(
                ExcelExportPort.Column.builder().header("Session ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Tutor ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Tutor Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Student ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Student Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Subject").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Date").type(ExcelExportPort.ColumnType.DATE).build(),
                ExcelExportPort.Column.builder().header("Start").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("End").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Price").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                ExcelExportPort.Column.builder().header("Status").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Payment Status").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Order Status").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Created Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Last Modified Date").type(ExcelExportPort.ColumnType.DATE_TIME).build()
        );

        String period = buildPeriodLabel(working.getDateFrom(), working.getDateTo());
        return excelExportPort.exportRevenueReport(ExcelExportPort.ExcelExportRequest.builder()
                .fileName("sessions.xlsx")
                .sheetName("Sessions")
                .title("Báo cáo buổi học")
                .companyName("Edufy")
                .reportPeriod(period)
                .columns(columns)
                .rows(new java.util.ArrayList<>(rows))
                .build());
    }

    private Pageable buildPageable(AdminSessionSearchCriteriaDTO criteria, Integer page, Integer size, String sort) {
        int pageNumber = page != null ? page : (criteria != null && criteria.getPage() != null ? criteria.getPage() : 0);
        int pageSize = size != null ? size : (criteria != null && criteria.getSize() != null ? criteria.getSize() : 20);
        return PageRequest.of(Math.max(pageNumber, 0), Math.min(pageSize, EXPORT_PAGE_SIZE), buildSort(sort, criteria));
    }

    private Sort buildSort(String sortParam, AdminSessionSearchCriteriaDTO criteria) {
        String workingSort = sortParam;
        if ((workingSort == null || workingSort.isBlank()) && criteria != null) {
            workingSort = criteria.getSort();
        }
        if (workingSort == null || workingSort.isBlank()) {
            return Sort.by(Sort.Order.desc("createdDate"));
        }
        String[] parts = workingSort.split(",");
        String property = parts[0].trim();
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, property));
    }

    private Pageable buildPageable(AdminSessionSearchCriteriaDTO criteria) {
        int page = criteria.getPage() == null ? 0 : criteria.getPage();
        int size = criteria.getSize() == null ? 20 : criteria.getSize();
        return PageRequest.of(page, size);
    }

    private String buildPeriodLabel(java.time.LocalDate from, java.time.LocalDate to) {
        if (from == null && to == null) {
            return "Tất cả thời gian";
        }
        String fromStr = from != null ? from.toString() : "...";
        String toStr = to != null ? to.toString() : "...";
        return fromStr + " - " + toStr;
    }
}
