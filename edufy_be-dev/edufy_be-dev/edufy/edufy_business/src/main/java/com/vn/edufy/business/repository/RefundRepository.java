package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Refund;
import com.vn.edufy.business.dto.refund.RefundFilterDTO;
import com.vn.edufy.common.enums.refund.Status;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

public interface RefundRepository {
    Refund save(Refund refund);
    Optional<Refund> findRefundById(String sessionId);
    boolean existsOrderItemIdAndStatusIn(String sessionId, String studentId, List<Status> statuses);
    Page<Refund> findRefunds(Pageable pageable, RefundFilterDTO filter);
    Page<Refund> findRefundsByStudent(Pageable pageable, RefundFilterDTO filter, String studentId);
    int softDeleteById(String id);
    int restoreById(String id);
    int hardDelete(String id);
    Page<Refund> findRefundsInTrash(Pageable pageable, RefundFilterDTO filter);
}
