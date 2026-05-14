package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.domain.FavouriteTutor;
import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.dto.favouritetutor.FavouriteTutorSaveDTO;
import com.vn.edufy.business.repository.FavouriteTutorRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.FavouriteTutorService;
import com.vn.edufy.common.enums.aws.UserEventType;
import com.vn.edufy.common.util.UserUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class FavouriteTutorServiceImpl implements FavouriteTutorService {
    private final FavouriteTutorRepository favouriteTutorRepository;
    private final UserRepository<Student> studentUserRepository;
    private final InteractionPublisher interactionPublisher;

    @Override
    public void save(FavouriteTutorSaveDTO favouriteTutorSaveDTO, String sessionHeaderId) {
        String accountStudentId = UserUtil.getCurrentUserId();
        Student student = studentUserRepository.getUserByAccountId(accountStudentId);
        String studentId = student.getId();
        String tutorId = favouriteTutorSaveDTO.getTutorId();
        FavouriteTutor favouriteTutor = FavouriteTutor.builder()
                .studentId(studentId)
                .tutorId(tutorId)
                .build();
        favouriteTutorRepository.save(favouriteTutor);
        interactionPublisher.publish(studentId, tutorId, sessionHeaderId, UserEventType.FAVOURITE, null);
    }

    @Override
    @Transactional
    public void deleteFavouriteTutorById(String tutorId) {
        String accountStudentId = UserUtil.getCurrentUserId();
        String studentId = studentUserRepository.getUserByAccountId(accountStudentId).getId();
        favouriteTutorRepository.deleteFavouriteTutorByIdAndStudentId(tutorId, studentId);
    }
}
