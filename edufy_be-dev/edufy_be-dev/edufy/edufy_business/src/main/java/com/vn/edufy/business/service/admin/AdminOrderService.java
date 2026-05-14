package com.vn.edufy.business.service.admin;

import com.vn.edufy.business.dto.admin.AdminOrderDetailDTO;
import com.vn.edufy.business.dto.admin.AdminOrderSummaryDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.command.AdminOrderReconcileCommandDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminOrderSearchCriteriaDTO;
import java.util.List;
import org.springframework.data.domain.Page;

public interface AdminOrderService {
    Page<AdminOrderSummaryDTO> searchOrders(AdminOrderSearchCriteriaDTO criteria, int page, int size, String sort);
    AdminOrderDetailDTO getOrderDetail(String orderId);
    List<TransactionAdminSummaryDTO> getOrderTransactions(String orderId);
    void reconcileOrder(AdminOrderReconcileCommandDTO command);
    byte[] exportOrders(AdminOrderSearchCriteriaDTO criteria, Integer page, Integer size, String sort);
}
