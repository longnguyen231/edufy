package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.refund.RefundDecisionRequestDTO;
import com.vn.edufy.application.dto.request.refund.RefundRequestDTO;
import com.vn.edufy.business.dto.refund.RefundDTO;
import com.vn.edufy.business.dto.refund.RefundDecisionDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface RefundReqResMapper {
    RefundDTO from(RefundRequestDTO requestDTO);
    RefundDecisionDTO from(RefundDecisionRequestDTO requestDTO);
}
