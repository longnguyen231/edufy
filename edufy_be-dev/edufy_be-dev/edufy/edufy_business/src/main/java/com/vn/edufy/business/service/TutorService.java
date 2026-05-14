package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.tutor.*;
import org.springframework.data.domain.Page;

import java.util.List;

public interface TutorService {
    Tutor getTutorByAccountId(String accountId);
    Page<TutorDTO> getTutors(TutorSearchDTO tutorSearchDTO, String sessionHeaderId);
    TutorSessionDTO getTutorSessionById(String tutorId);
    TutorSubjectDTO getTutorSubjectById(String tutorId, String sessionHeaderId);
    Page<TutorDTO> getTutorsByStudentId(TutorSearchDTO tutorSearchDTO);
    TutorProfileDTO editTutor(String id, TutorProfileDTO tutor);
    Tutor getTutorPreviewById(String tutorId, String sessionHeaderId);
    TutorMetricsDTO getTutorMetrics(String tutorId);
    List<TutorDTO> getTopTutors(int limit);
    List<TutorDTO> getTopFavouriteTutors(int limit);
    String getAvatar();
    Page<TutorPayrollDTO> getTutorPayrolls(TutorPayrollSearchDTO searchDTO);
    TutorProfileDTO getTutorProfileByAccountId(String accountId);
    TutorProfileDTO getTutorProfileById(String id);
}
