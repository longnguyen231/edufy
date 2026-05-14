package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Contract;

public interface ContractSignTokenService {
    String ensureToken(Contract contract);

    Contract requireValidToken(String contractId, String token, String email, boolean requireEmail);

    void assertValid(Contract contract, String token, String email, boolean requireEmail);
}
