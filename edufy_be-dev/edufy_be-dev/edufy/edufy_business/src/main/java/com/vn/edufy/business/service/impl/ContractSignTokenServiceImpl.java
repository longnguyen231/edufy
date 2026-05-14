package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.ContractSignTokenService;
import com.vn.edufy.common.constant.DateTimeConstant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ContractSignTokenServiceImpl implements ContractSignTokenService {

    private final ContractRepository contractRepository;
    private final UserRepository<Tutor> tutorRepository;

    @Value("${edufy.contract.link-ttl-hours:72}")
    private long linkTtlHours;

    @Override
    @Transactional
    public String ensureToken(Contract contract) {
        if (contract == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Thiếu thông tin hợp đồng.",
                    HttpStatus.BAD_REQUEST);
        }
        LocalDateTime now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        if (isTokenValid(contract, now)) {
            return contract.getSignToken();
        }
        String token = UUID.randomUUID().toString().replace("-", "");
        LocalDateTime expiresAt = computeExpiry(now);
        contract.setSignToken(token);
        contract.setSignTokenExpiresAt(expiresAt);
        contract.setLastModifiedDate(now);
        if (!StringUtils.hasText(contract.getLastModifiedBy())) {
            contract.setLastModifiedBy("system");
        }
        contractRepository.save(contract);
        log.info("[ContractSignToken] Issued new sign token for contract {} expiring at {}", contract.getId(), expiresAt);
        return token;
    }

    @Override
    @Transactional(readOnly = true)
    public Contract requireValidToken(String contractId, String token, String email, boolean requireEmail) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy hợp đồng: " + contractId,
                        HttpStatus.NOT_FOUND
                ));
        assertValid(contract, token, email, requireEmail);
        return contract;
    }

    @Override
    @Transactional(readOnly = true)
    public void assertValid(Contract contract, String token, String email, boolean requireEmail) {
        LocalDateTime now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        if (!StringUtils.hasText(token)) {
            throw new BusinessException(
                    HttpStatus.FORBIDDEN.value(),
                    "Thiếu mã truy cập hợp đồng.",
                    HttpStatus.FORBIDDEN
            );
        }
        if (!StringUtils.hasText(contract.getSignToken()) || !token.equals(contract.getSignToken())) {
            throw new BusinessException(
                    HttpStatus.FORBIDDEN.value(),
                    "Mã truy cập không hợp lệ.",
                    HttpStatus.FORBIDDEN
            );
        }
        if (contract.getSignTokenExpiresAt() != null && now.isAfter(contract.getSignTokenExpiresAt())) {
            throw new BusinessException(
                    HttpStatus.GONE.value(),
                    "Link ký hợp đồng đã hết hạn.",
                    HttpStatus.GONE
            );
        }

        if (requireEmail) {
            if (!StringUtils.hasText(email)) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Thiếu email để xác thực.",
                        HttpStatus.BAD_REQUEST
                );
            }
            validateEmail(contract, email);
        } else if (StringUtils.hasText(email)) {
            validateEmail(contract, email);
        }
    }

    private void validateEmail(Contract contract, String email) {
        tutorRepository.getUserById(contract.getTutorId()).ifPresent(tutor -> {
            if (StringUtils.hasText(tutor.getEmail()) && !tutor.getEmail().equalsIgnoreCase(email)) {
                throw new BusinessException(
                        HttpStatus.FORBIDDEN.value(),
                        "Email không khớp với hợp đồng.",
                        HttpStatus.FORBIDDEN
                );
            }
        });
    }

    private boolean isTokenValid(Contract contract, LocalDateTime now) {
        return StringUtils.hasText(contract.getSignToken())
                && contract.getSignTokenExpiresAt() != null
                && now.isBefore(contract.getSignTokenExpiresAt());
    }

    private LocalDateTime computeExpiry(LocalDateTime now) {
        long ttl = linkTtlHours > 0 ? linkTtlHours : 72;
        return now.plusHours(ttl);
    }
}
