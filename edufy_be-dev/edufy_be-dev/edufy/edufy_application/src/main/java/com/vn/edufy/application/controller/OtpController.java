package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.otp.SendOtpRequestDTO;
import com.vn.edufy.application.dto.request.otp.VerifyOtpRequestDTO;
import com.vn.edufy.application.mapper.OtpReqResMapper;
import com.vn.edufy.business.service.OtpService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/otp")
@RequiredArgsConstructor
public class OtpController {
    private final OtpService studentOtpServiceImpl;
    private final OtpService tutorOtpServiceImpl;
    private final OtpReqResMapper otpReqResMapper;

    @PostMapping("/send")
    public BaseResponse<Void> sendOtp(@RequestBody @Valid SendOtpRequestDTO request) {
        studentOtpServiceImpl.sendOtp(request.getEmail(), request.getType());
        return BaseResponse.success();
    }

    @PostMapping("/tutor/send")
    public BaseResponse<Void> sendTutorOtp(@RequestBody @Valid SendOtpRequestDTO request) {
        tutorOtpServiceImpl.sendOtp(request.getEmail(), request.getType());
        return BaseResponse.success();
    }

    @PostMapping("/verify")
    public BaseResponse<String> verifyOtp(@Valid @RequestBody VerifyOtpRequestDTO request) {
        studentOtpServiceImpl.verifyOtp(otpReqResMapper.toVerified(request));
        return BaseResponse.success("OTP verified successfully");
    }

    @PostMapping("/tutor/verify")
    public BaseResponse<String> verifyTutorOtp(@Valid @RequestBody VerifyOtpRequestDTO request) {
        tutorOtpServiceImpl.verifyOtp(otpReqResMapper.toVerified(request));
        return BaseResponse.success("OTP verified successfully");
    }
}
