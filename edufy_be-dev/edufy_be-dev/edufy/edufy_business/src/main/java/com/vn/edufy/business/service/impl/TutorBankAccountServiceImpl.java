package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.BankAccount;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.bank.BankAccountDTO;
import com.vn.edufy.business.mapper.BankAccountMapper;
import com.vn.edufy.business.repository.BankAccountRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.BankAccountService;
import com.vn.edufy.common.enums.bank.EntityType;
import com.vn.edufy.common.util.UserUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class TutorBankAccountServiceImpl implements BankAccountService {
    private final UserRepository<Tutor> userTutorRepository;
    private final BankAccountRepository bankAccountRepository;
    private final BankAccountMapper bankAccountMapper;

    @Override
    public BankAccountDTO getMyBankAccount() {
        String accountId = UserUtil.getCurrentUserId();

        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if (tutor == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Không tìm thấy thông tin gia sư",
                    HttpStatus.BAD_REQUEST
            );
        }

        return bankAccountRepository
                .findFirstByEntityId(tutor.getId(), EntityType.TUTOR)
                .map(bankAccountMapper::from)
                .orElse(null);
    }

    @Override
    public void save(BankAccountDTO bankAccountDTO) {
        String accountId = UserUtil.getCurrentUserId();
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if (tutor == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Không tìm thấy thông tin gia sư",
                    HttpStatus.BAD_REQUEST
            );
        }
        BankAccount bankAccount = bankAccountRepository.findFirstByEntityId(tutor.getId(), EntityType.TUTOR).orElse(null);
        if (bankAccount == null) {
            bankAccount = BankAccount.builder()
                        .entityId(tutor.getId())
                        .entityType(com.vn.edufy.common.enums.bank.EntityType.TUTOR)
                        .bankName(bankAccountDTO.getBankName())
                        .accountName(bankAccountDTO.getAccountName())
                        .accountNumber(bankAccountDTO.getAccountNumber())
                        .bankBin(bankAccountDTO.getBankBin())
                        .shortName(bankAccountDTO.getShortName())
                        .logo(bankAccountDTO.getLogo())
                        .build();
            }
            else {
                bankAccount.setBankName(bankAccountDTO.getBankName());
                bankAccount.setAccountName(bankAccountDTO.getAccountName());
                bankAccount.setAccountNumber(bankAccountDTO.getAccountNumber());
                bankAccount.setBankBin(bankAccountDTO.getBankBin());
                bankAccount.setShortName(bankAccountDTO.getShortName());
                bankAccount.setLogo(bankAccountDTO.getLogo());
            }
            bankAccountRepository.save(bankAccount);
    }
}
