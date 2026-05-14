package com.vn.edufy.business.repository.admin;

import com.vn.edufy.business.dto.admin.criteria.AdminTransactionSearchCriteriaDTO;
import com.vn.edufy.business.repository.admin.model.AdminTransactionReadModel;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AdminTransactionReadRepository {
    Page<AdminTransactionReadModel> searchTransactions(AdminTransactionSearchCriteriaDTO criteria, Pageable pageable);
    AdminTransactionReadModel getDetail(String id);
    void updateStatus(String id, String status, String note);
}
