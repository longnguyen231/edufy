package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.business.dto.bank.BankAccountDTO;
import com.vn.edufy.business.dto.bank.BankDTO;
import com.vn.edufy.business.service.BankAccountService;
import com.vn.edufy.business.service.BankService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/v1/banks")
@RequiredArgsConstructor
public class BankAccountController {
    private final BankAccountService tutorBankAccountServiceImpl;
    private final BankAccountService studentBankAccountServiceImpl;
    private final BankService bankService;

    @GetMapping
    public BaseResponse<List<BankDTO>> getBanks() {
        return BaseResponse.success(bankService.getBanks());
    }

    @GetMapping("student")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<BankAccountDTO> getBankForStudent() {
        return BaseResponse.success(studentBankAccountServiceImpl.getMyBankAccount());
    }

    @GetMapping("tutor")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<BankAccountDTO> getBankForTutor() {
        return BaseResponse.success(tutorBankAccountServiceImpl.getMyBankAccount());
    }

    @PutMapping("student")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<Void> saveBankStudent(@RequestBody @Valid BankAccountDTO bankAccountDTO) {
        studentBankAccountServiceImpl.save(bankAccountDTO);
        return BaseResponse.success();
    }

    @PutMapping("tutor")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<Void> saveBankTutor(@RequestBody @Valid BankAccountDTO bankAccountDTO) {
        tutorBankAccountServiceImpl.save(bankAccountDTO);
        return BaseResponse.success();
    }
}
