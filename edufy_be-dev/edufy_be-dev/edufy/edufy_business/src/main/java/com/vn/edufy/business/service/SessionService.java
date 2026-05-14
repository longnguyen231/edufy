package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.payment.PaymentRequestDTO;
import com.vn.edufy.business.dto.qrcode.QrCodeDTO;
import com.vn.edufy.business.dto.session.*;
import com.vn.edufy.common.enums.session.Status;
import org.springframework.data.domain.Page;

import java.util.List;

public interface SessionService {
    QrCodeDTO bookSession(BookSessionDTO bookSessionDTO, String sessionHeaderId);
    Page<SessionDTO> findAllByAccountStudentId(SessionSearchDTO sessionSearchDTO);
    Page<SessionDTO> findAllByAccountTutorId(SessionSearchDTO sessionSearchDTO);
    Page<SessionDTO> findWeeklySessionsByTutorId(String tutorId, SessionTutorSearchDTO sessionSearchDTO);
    List<SessionSimpleDTO> findCancelledSessionsOfCurrentStudent();
    void editSession(String id, Status status);
    SessionStudentDTO getSessionByIdOfStudent(String id);
    SessionTutorDTO getSessionTutorByIdOfTutor(String id);
    void create(CreateSessionDTO sessionDTO);
    void tutorEditSession(String id, TutorSessionUpdateDTO tutorSessionUpdateDTO);
    void studentCancelSession(String id);
    void processSessionsForDailyJob();
    MonthlySessionStatisticDTO getMonthlySessionStatisticDTO(Integer month, Integer year);
    List<SessionDTO> getMonthlySessionWithStatistic(Integer month, Integer year);
    void processDepositPayment(PaymentRequestDTO payment, String sessionHeaderId);
    void cancelledSession();
}
