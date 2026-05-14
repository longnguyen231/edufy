package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.refund.*;
import org.springframework.data.domain.Page;

public interface RefundService {
    void createRefundRequestByStudent(RefundDTO dto);
    void responseRefundRequest(String id, RefundDecisionDTO refundDecision);
    RefundDetailDTO getRefundDetail(String id);
    Page<RefundListDTO> getRefundsByStudent(RefundSearchDTO refundSearchDTO);
    Page<RefundListDTO> getRefunds(RefundSearchDTO refundSearchDTO);
    void softDelete(String id);
    void restore(String id);
    void hardDelete(String id);
    Page<RefundListDTO> getRefundsInTrash(RefundSearchDTO refundSearchDTO);
}
