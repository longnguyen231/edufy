package com.vn.edufy.business.repository;

import com.vn.edufy.business.dto.bank.BankDTO;

import java.util.List;

public interface BankRepository {
    List<BankDTO> getBanks();
}
