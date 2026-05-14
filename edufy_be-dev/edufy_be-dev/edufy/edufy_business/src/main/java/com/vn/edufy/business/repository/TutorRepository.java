package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.tutor.TutorFilterDTO;
import com.vn.edufy.business.dto.tutor.TutorStudentCountDTO;
import com.vn.edufy.common.enums.tutor.Status;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public interface TutorRepository {
    Page<Tutor> getTutorsByStudentId(Pageable pageable, TutorFilterDTO filter, String studentId);
    List<TutorStudentCountDTO> getTopTutorsByStudentCount(int limit);
    List<Tutor> getTutorByIds(Set<String> ids);
    List<Tutor> getTutorByIdsIncludingDeleted(Set<String> ids);
    Page<Tutor> findTutorsWithCompletedSessionsInMonth(
            LocalDate startOfMonth,
            LocalDate endOfMonth,
            Pageable pageable
    );
    Page<Tutor> findTutorsReadyForPayroll(
            LocalDate startOfMonth,
            LocalDate endOfMonth,
            Pageable pageable,
            String keyword
    );
    Page<Tutor> findAllTutorsByStatus(Status status, Pageable pageable);
    List<String> getTutorIds(TutorFilterDTO filter);
}
