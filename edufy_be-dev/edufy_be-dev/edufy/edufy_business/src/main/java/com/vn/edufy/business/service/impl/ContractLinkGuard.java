package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.common.constant.DateTimeConstant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * Guard that blocks contract signing links after a configurable TTL.
 */
@Component
public class ContractLinkGuard {

    private final long linkTtlHours;
    private final ContractRepository contractRepository;

    public ContractLinkGuard(@Value("${edufy.contract.link-ttl-hours:72}") long linkTtlHours, ContractRepository contractRepository) {
        this.linkTtlHours = linkTtlHours;
        this.contractRepository = contractRepository;
    }

    public void ensureLinkActive(Contract contract) {
        if (contract == null || contract.getCreateDate() == null) {
            return;
        }
        if (linkTtlHours <= 0) {
            return;
        }

        LocalDateTime expiresAt = contract.getCreateDate().plusHours(linkTtlHours);
        if (LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID).isAfter(expiresAt)) {
            throw new BusinessException(
                    HttpStatus.GONE.value(),
                    "Đường dẫn ký hợp đồng đã hết hạn. Vui lòng yêu cầu gửi lại hợp đồng mới.",
                    HttpStatus.GONE
            );
        }
    }

    public void ensureContractInactive(String tutorId) {
        if (tutorId == null || tutorId.isEmpty()) {
            return;
        }
        boolean hasActiveContract = contractRepository.existsEffectiveContractForTutor(tutorId, LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        if (hasActiveContract) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Tutor đã có hợp đồng hiệu lực. Không thể ký hợp đồng mới.",
                    HttpStatus.CONFLICT
            );
        }
    }
}
