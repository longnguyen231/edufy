package com.vn.edufy.business.service.admin.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Order;
import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.business.domain.Transaction;
import com.vn.edufy.business.dto.admin.AdminOrderDetailDTO;
import com.vn.edufy.business.dto.admin.AdminOrderSummaryDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.PaymentConsistencyResultDTO;
import com.vn.edufy.business.dto.admin.command.AdminOrderReconcileCommandDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminOrderSearchCriteriaDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminTransactionSearchCriteriaDTO;
import com.vn.edufy.business.mapper.AdminOrderReadMapper;
import com.vn.edufy.business.repository.OrderItemRepository;
import com.vn.edufy.business.repository.OrderRepository;
import com.vn.edufy.business.repository.TransactionRepository;
import com.vn.edufy.business.repository.admin.AdminOrderReadRepository;
import com.vn.edufy.business.repository.admin.AdminTransactionReadRepository;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.service.admin.AdminOrderService;
import com.vn.edufy.business.service.domain.PaymentConsistencyValidator;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminOrderServiceImpl implements AdminOrderService {

    private final AdminOrderReadRepository adminOrderReadRepository;
    private final AdminTransactionReadRepository adminTransactionReadRepository;
    private final PaymentConsistencyValidator paymentConsistencyValidator;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final TransactionRepository transactionRepository;
    private final AdminOrderReadMapper adminOrderReadMapper;
    private final ExcelExportPort excelExportPort;
    private static final int EXPORT_PAGE_SIZE = 2000;

    @Override
    public org.springframework.data.domain.Page<AdminOrderSummaryDTO> searchOrders(AdminOrderSearchCriteriaDTO criteria,
                                                                                  int page,
                                                                                  int size,
                                                                                  String sort) {
        Pageable pageable = buildPageable(page, size, sort);
        return adminOrderReadRepository.searchOrders(criteria, pageable)
                .map(adminOrderReadMapper::toSummary);
    }

    @Override
    public AdminOrderDetailDTO getOrderDetail(String orderId) {
        return adminOrderReadRepository.getOrderDetail(orderId)
                .map(adminOrderReadMapper::toDetail)
                .orElse(null);
    }

    @Override
    public List<TransactionAdminSummaryDTO> getOrderTransactions(String orderId) {
        AdminTransactionSearchCriteriaDTO txCriteria = AdminTransactionSearchCriteriaDTO.builder()
                .entityId(orderId)
                .page(0)
                .size(Integer.MAX_VALUE)
                .build();
        return adminTransactionReadRepository.searchTransactions(txCriteria, PageRequest.of(0, Integer.MAX_VALUE))
                .map(adminOrderReadMapper::toTransactionSummary)
                .getContent();
    }

    @Transactional
    @Override
    public void reconcileOrder(AdminOrderReconcileCommandDTO command) {
        Order order = orderRepository.findByOrderId(command.getOrderId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy đơn hàng",
                        HttpStatus.NOT_FOUND
                ));
        List<OrderItem> orderItems = orderItemRepository.findOrderItemByOrderId(order.getId());
        List<Transaction> transactions = transactionRepository.findByStatusAndExpiresAtBefore(null, null);
        PaymentConsistencyResultDTO result = paymentConsistencyValidator.validate(order, orderItems, transactions);
        if (!result.isConsistent()) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Phát hiện sai lệch thanh toán: " + String.join(",", result.getIssues()),
                    HttpStatus.CONFLICT
            );
        }
        // Additional reconcile logic can be added here.
    }

    @Override
    public byte[] exportOrders(AdminOrderSearchCriteriaDTO criteria, Integer page, Integer size, String sort) {
        AdminOrderSearchCriteriaDTO working = criteria != null ? criteria : new AdminOrderSearchCriteriaDTO();
        List<List<Object>> rows = new java.util.ArrayList<>();
        int pageIndex = page != null ? page : 0;
        int pageSize = size != null ? size : EXPORT_PAGE_SIZE;
        String sortParam = sort != null ? sort : working.getSort();
        Page<AdminOrderSummaryDTO> result;
        do {
            result = searchOrders(working, pageIndex, pageSize, sortParam);
            result.getContent().forEach(o -> rows.add(List.of(
                    o.getId(),
                    o.getStudentId(),
                    o.getStudentName(),
                    o.getTotalAmount(),
                    o.getStatus(),
                    o.getPaymentStatus(),
                    o.getSessionCount(),
                    o.getCreatedDate(),
                    o.getLastModifiedDate()
            )));
            pageIndex++;
        } while (result.hasNext());

        List<ExcelExportPort.Column> columns = List.of(
                ExcelExportPort.Column.builder().header("Order ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Student ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Student Name").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Total Amount").type(ExcelExportPort.ColumnType.CURRENCY).currencySymbol("₫").build(),
                ExcelExportPort.Column.builder().header("Status").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Payment Status").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Sessions").type(ExcelExportPort.ColumnType.INTEGER).build(),
                ExcelExportPort.Column.builder().header("Created Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Last Modified Date").type(ExcelExportPort.ColumnType.DATE_TIME).build()
        );

        String period = buildPeriodLabel(working.getCreatedFrom(), working.getCreatedTo());
        return excelExportPort.exportRevenueReport(ExcelExportPort.ExcelExportRequest.builder()
                .fileName("orders.xlsx")
                .sheetName("Orders")
                .title("Báo cáo đơn hàng")
                .companyName("Edufy")
                .reportPeriod(period)
                .columns(columns)
                .rows(new java.util.ArrayList<>(rows))
                .build());
    }

    private Pageable buildPageable(Integer page, Integer size, String sort) {
        int pageNumber = page == null || page < 0 ? 0 : page;
        int pageSize = size == null || size <= 0 ? 20 : size;
        return PageRequest.of(pageNumber, pageSize, buildSort(sort));
    }

    private Sort buildSort(String sortParam) {
        if (!org.springframework.util.StringUtils.hasText(sortParam)) {
            return Sort.by(Sort.Order.desc("createdDate"));
        }
        String[] parts = sortParam.split(",");
        String property = parts[0].trim();
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(direction, property));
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
}
