package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.otp.VerifyOtpRequestDTO;
import com.vn.edufy.business.domain.Otp;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface OtpReqResMapper {
    Otp toVerified(VerifyOtpRequestDTO verifyOtpRequestDTO);
}
