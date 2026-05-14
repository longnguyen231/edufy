package com.vn.edufy.application.mapper.admin;

import com.vn.edufy.application.dto.admin.AdminOrderDetailDTO;
import com.vn.edufy.application.dto.admin.AdminOrderSummaryDTO;
import com.vn.edufy.application.dto.admin.command.AdminOrderReconcileCommandDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface AdminOrderApiMapper {
    AdminOrderSummaryDTO toApi(com.vn.edufy.business.dto.admin.AdminOrderSummaryDTO source);
    AdminOrderDetailDTO toApi(com.vn.edufy.business.dto.admin.AdminOrderDetailDTO source);
    com.vn.edufy.application.dto.admin.TransactionAdminSummaryDTO toApi(TransactionAdminSummaryDTO source);

    @Mapping(target = "adminId", source = "adminId")
    com.vn.edufy.business.dto.admin.command.AdminOrderReconcileCommandDTO toBiz(AdminOrderReconcileCommandDTO source);
}
