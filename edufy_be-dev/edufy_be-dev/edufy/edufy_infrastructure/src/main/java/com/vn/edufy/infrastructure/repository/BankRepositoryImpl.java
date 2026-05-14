package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.dto.bank.BankDTO;
import com.vn.edufy.business.repository.BankRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Repository;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.List;
import java.util.Map;

@Repository
@RequiredArgsConstructor
@Slf4j
public class BankRepositoryImpl implements BankRepository {

    private final WebClient webClient;

    @Override
    public List<BankDTO> getBanks() {
        Map<String, Object> response = webClient.get()
                .uri("https://api.vietqr.io/v2/banks")
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block();
        List<Map<String, Object>> data = (List<Map<String, Object>>) response.get("data");
        return data.stream()
                .map(item -> {
                    BankDTO dto = new BankDTO();
                    dto.setName((String) item.get("name"));
                    dto.setAcqId((String) item.get("bin"));
                    dto.setShortName((String) item.get("shortName"));
                    dto.setLogo((String) item.get("logo"));
                    return dto;
                })
                .toList();
    }
}
