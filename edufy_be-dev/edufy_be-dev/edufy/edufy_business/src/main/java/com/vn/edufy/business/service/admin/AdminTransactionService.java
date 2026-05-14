package com.vn.edufy.business.service.admin;

import com.vn.edufy.business.dto.admin.AdminTransactionDetailDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminTransactionSearchCriteriaDTO;
import org.springframework.data.domain.Page;

public interface AdminTransactionService {
    Page<TransactionAdminSummaryDTO> searchTransactions(AdminTransactionSearchCriteriaDTO criteria);
    AdminTransactionDetailDTO getDetail(String id);
    AdminTransactionDetailDTO confirmReceived(String id);
    byte[] exportTransactions(AdminTransactionSearchCriteriaDTO criteria);
}
