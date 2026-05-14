package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.dto.bank.BankDTO;
import com.vn.edufy.business.repository.BankRepository;
import com.vn.edufy.business.service.BankService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class BankServiceImpl implements BankService {
    private final BankRepository bankRepository;

    @Override
    public List<BankDTO> getBanks() {
        return bankRepository.getBanks();
    }
}
