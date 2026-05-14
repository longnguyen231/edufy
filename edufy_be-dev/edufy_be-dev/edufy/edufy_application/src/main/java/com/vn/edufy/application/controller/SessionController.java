package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.session.BookSessionRequestDTO;
import com.vn.edufy.application.dto.request.session.CreateSessionRequestDTO;
import com.vn.edufy.application.dto.request.session.StatusSessionRequestDTO;
import com.vn.edufy.application.dto.request.webhook.CassoHookRequest;
import com.vn.edufy.application.mapper.SessionReqResMapper;
import com.vn.edufy.business.dto.payment.PaymentRequestDTO;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
import com.vn.edufy.business.dto.session.*;
import com.vn.edufy.business.service.SessionService;
import com.vn.edufy.common.enums.session.Status;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/v1/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionService sessionService;
    private final SessionReqResMapper sessionReqResMapper;

    @GetMapping("/monthly-statistic")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<MonthlySessionStatisticDTO> getMonthlyStatistic(@RequestParam(required = false) Integer month,
                                                                        @RequestParam(required = false) Integer year) {
        return BaseResponse.success(sessionService.getMonthlySessionStatisticDTO(month, year));
    }

    @GetMapping("/monthly")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<List<SessionDTO>> getMonthlySessions(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year
    ) {
        return BaseResponse.success(sessionService.getMonthlySessionWithStatistic(month, year));
    }

    @PostMapping("/book")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<QrCodeDTO> bookSessions(@RequestBody @Valid BookSessionRequestDTO bookSessionRequestDTO, @RequestHeader(value = "x-session-id", required = false) String sessionHeaderId) {
        return BaseResponse.success(sessionService.bookSession(sessionReqResMapper.toBookSession(bookSessionRequestDTO), sessionHeaderId));
    }

    @PostMapping("/webhook-event-handler")
    public BaseResponse<String> handleWebhookEvent(@RequestBody CassoHookRequest request,
                                                   @RequestHeader(value = "x-session-id", required = false) String sessionHeaderId) {
        PaymentRequestDTO paymentData = request.getData();
        sessionService.processDepositPayment(paymentData, sessionHeaderId);
        return BaseResponse.success();
    }

    @GetMapping("student")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<List<SessionDTO>> getSessionStudentByAccountId(@ModelAttribute SessionSearchDTO sessionSearchDTO) {
        return BaseResponse.success(sessionService.findAllByAccountStudentId(sessionSearchDTO));
    }

    @GetMapping("student/cancelled")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<List<SessionSimpleDTO>> getCancelledSessionsOfCurrentStudent() {
        return BaseResponse.success(sessionService.findCancelledSessionsOfCurrentStudent());
    }

    @GetMapping("tutor")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<List<SessionDTO>> getSessionTutorByAccountId(@ModelAttribute SessionSearchDTO sessionSearchDTO) {
        return BaseResponse.success(sessionService.findAllByAccountTutorId(sessionSearchDTO));
    }

    @GetMapping("tutor/{tutorId}/weekly")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<List<SessionDTO>> getWeeklySessionsByTutorId(@PathVariable("tutorId") String tutorId,
                                                                     @ModelAttribute SessionTutorSearchDTO sessionSearchDTO) {
        return BaseResponse.success(sessionService.findWeeklySessionsByTutorId(tutorId, sessionSearchDTO));
    }

    @PatchMapping("tutor/{id}")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<Void> updateSessionTutor(@PathVariable("id") String id,
                                                 @RequestBody @Valid StatusSessionRequestDTO statusSessionRequestDTO) {
        sessionService.tutorEditSession(id, sessionReqResMapper.toTutorSessionUpdate(statusSessionRequestDTO));
        return BaseResponse.success();
    }

    @PatchMapping("student/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<Void> updateSessionStudent(@PathVariable("id") String id) {
        sessionService.studentCancelSession(id);
        return BaseResponse.success();
    }

    @GetMapping("tutor/details/{sessionId}")
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<SessionStudentDTO> getSessionStudentById(@PathVariable("sessionId") String sessionId) {
        return BaseResponse.success(sessionService.getSessionByIdOfStudent(sessionId));
    }

    @GetMapping("student/details/{sessionId}")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<SessionTutorDTO> getSessionTutorById(@PathVariable("sessionId") String sessionId) {
        return BaseResponse.success(sessionService.getSessionTutorByIdOfTutor(sessionId));
    }

    @PatchMapping("{id}")
    public BaseResponse<Void> updateSession(@PathVariable("id") String id, @RequestBody @Valid Status status) {
        sessionService.editSession(id, status);
        return BaseResponse.success();
    }

    @PostMapping
    @PreAuthorize("hasRole('TUTOR')")
    public BaseResponse<Void> createSession(@RequestBody @Valid CreateSessionRequestDTO createSessionRequestDTO) {
        sessionService.create(sessionReqResMapper.toCreateSession(createSessionRequestDTO));
        return BaseResponse.success();
    }

    @PatchMapping("student/cancelled")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<Void> cancelledSession() {
        sessionService.cancelledSession();
        return BaseResponse.success();
    }
}
