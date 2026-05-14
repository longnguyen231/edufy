package com.vn.edufy.business.repository.admin;

import com.vn.edufy.business.dto.admin.criteria.AdminOrderSearchCriteriaDTO;
import com.vn.edufy.business.repository.admin.model.AdminOrderDetailReadModel;
import com.vn.edufy.business.repository.admin.model.AdminOrderReadModel;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

public interface AdminOrderReadRepository {
    Page<AdminOrderReadModel> searchOrders(AdminOrderSearchCriteriaDTO criteria, Pageable pageable);

    Optional<AdminOrderDetailReadModel> getOrderDetail(String orderId);
}
