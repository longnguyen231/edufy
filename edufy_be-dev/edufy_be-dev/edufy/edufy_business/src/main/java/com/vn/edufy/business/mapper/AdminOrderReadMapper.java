package com.vn.edufy.business.mapper;

import com.vn.edufy.business.dto.admin.AdminOrderDetailDTO;
import com.vn.edufy.business.dto.admin.AdminOrderSummaryDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.business.repository.admin.model.AdminOrderDetailReadModel;
import com.vn.edufy.business.repository.admin.model.AdminOrderReadModel;
import com.vn.edufy.business.repository.admin.model.AdminTransactionReadModel;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AdminOrderReadMapper {
    AdminOrderSummaryDTO toSummary(AdminOrderReadModel model);
    AdminOrderDetailDTO toDetail(AdminOrderDetailReadModel model);
    TransactionAdminSummaryDTO toTransactionSummary(AdminTransactionReadModel model);
}
