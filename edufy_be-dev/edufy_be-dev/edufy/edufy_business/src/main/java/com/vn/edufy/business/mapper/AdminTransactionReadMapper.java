package com.vn.edufy.business.mapper;

import com.vn.edufy.business.dto.admin.AdminTransactionDetailDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.business.repository.admin.model.AdminTransactionReadModel;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AdminTransactionReadMapper {
    TransactionAdminSummaryDTO toSummary(AdminTransactionReadModel model);
    AdminTransactionDetailDTO toDetail(AdminTransactionReadModel model);
}
