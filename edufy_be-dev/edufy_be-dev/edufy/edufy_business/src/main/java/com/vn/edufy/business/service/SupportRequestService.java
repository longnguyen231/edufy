package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.SupportRequest;
import com.vn.edufy.business.dto.support.SupportRequestDTO;
import com.vn.edufy.business.dto.support.SupportRequestSearchDTO;
import com.vn.edufy.common.enums.support.SupportStatus;
import org.springframework.data.domain.Page;

public interface SupportRequestService {
    void create(SupportRequest supportRequest);
    Page<SupportRequestDTO> search(SupportRequestSearchDTO searchDTO);
    void editStatus(String id , SupportStatus status);
}
