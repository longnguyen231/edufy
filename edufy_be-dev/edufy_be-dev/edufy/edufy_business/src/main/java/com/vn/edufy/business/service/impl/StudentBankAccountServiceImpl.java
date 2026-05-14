package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.BankAccount;
import com.vn.edufy.business.domain.Student;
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
public class StudentBankAccountServiceImpl implements BankAccountService {
    private final UserRepository<Student> userStudentRepository;
    private final BankAccountRepository bankAccountRepository;
    private final BankAccountMapper bankAccountMapper;

    @Override
    public BankAccountDTO getMyBankAccount() {
        String accountId = UserUtil.getCurrentUserId();

        Student student = userStudentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Không tìm thấy thông tin học viên",
                    HttpStatus.BAD_REQUEST
            );
        }

        return bankAccountRepository
                .findFirstByEntityId(student.getId(), EntityType.STUDENT)
                .map(bankAccountMapper::from)
                .orElse(null);
    }

    @Override
    public void save(BankAccountDTO bankAccountDTO) {
        String accountId = UserUtil.getCurrentUserId();
        Student student = userStudentRepository.getUserByAccountId(accountId);
        if (student == null) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Không tìm thấy thông tin học viên",
                    HttpStatus.BAD_REQUEST
            );
        }
        BankAccount bankAccount = bankAccountRepository
                .findFirstByEntityId(student.getId(), EntityType.STUDENT)
                .orElse(null);
        if (bankAccount == null) {
            bankAccount = BankAccount.builder()
                    .entityId(student.getId())
                    .entityType(EntityType.STUDENT)
                    .bankName(bankAccountDTO.getBankName())
                    .accountName(bankAccountDTO.getAccountName())
                    .accountNumber(bankAccountDTO.getAccountNumber())
                    .bankBin(bankAccountDTO.getBankBin())
                    .shortName(bankAccountDTO.getShortName())
                    .logo(bankAccountDTO.getLogo())
                    .build();
        } else {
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
