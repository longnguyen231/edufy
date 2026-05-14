package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.*;
import com.vn.edufy.business.dto.tutor.*;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.dto.session.SessionDTO;
import com.vn.edufy.business.dto.subject.SubjectDTO;
import com.vn.edufy.business.mapper.SubjectMapper;
import com.vn.edufy.business.mapper.TutorMapper;
import com.vn.edufy.business.repository.*;
import com.vn.edufy.business.service.TutorService;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.constant.TutorConstant;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.enums.aws.UserEventType;
import com.vn.edufy.common.enums.aws.Variant;
import com.vn.edufy.common.util.UserUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import jakarta.transaction.Transactional;
import org.springframework.data.domain.PageImpl;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TutorServiceImpl implements TutorService {

    private final TutorRepository tutorRepository;
    private final TutorSubjectRepository tutorSubjectRepository;
    private final SubjectRepository subjectRepository;
    private final TutorMapper tutorMapper;
    private final SubjectMapper subjectMapper;
    private final UserRepository<Tutor> userTutorRepository;
    private final UserRepository<Student> userStudentRepository;
    private final SessionRepository sessionRepository;
    private final InteractionPublisher interactionPublisher;
    private final TutorRecommendationMetricsComponent tutorRecommendationMetricsComponent;
    private final TutorPersonalizedRankingComponent tutorPersonalizedRankingComponent;
    private final RecommendClickRepository recommendClickRepository;
    private final RecommendationCacheSupporter recommendationCacheSupporter;
    private final AbRouter abRouter;
    private final AttachmentRepository attachmentRepository;
    private final CertificateRepository certificateRepository;
    private final FavouriteTutorRepository favouriteTutorRepository;
    private final TutorApplicationRepository tutorApplicationRepository;
    private static final int MIN_TOP_TUTOR_LIMIT = 5;
    private static final int MAX_TOP_TUTOR_LIMIT = 7;


    @Override
    public Tutor getTutorByAccountId(String accountId) {
        if (accountId.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Account Id invalid",
                    HttpStatus.BAD_REQUEST);
        }
        return userTutorRepository.getUserByAccountId(accountId);
    }

    @Override
    public TutorProfileDTO getTutorProfileByAccountId(String accountId) {
        if (accountId.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Account Id invalid",
                    HttpStatus.BAD_REQUEST);
        }
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if(tutor == null){
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), "Application not found", HttpStatus.NOT_FOUND);
        }
        TutorApplication tutorApplication = tutorApplicationRepository.findLatestApprovedByTutorId(tutor.getId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Application not found", HttpStatus.NOT_FOUND));
        TutorProfileDTO tutorProfileDTO = tutorMapper.toTutorProfileDto(tutor);
        tutorProfileDTO.setExperience(tutorApplication.getExperience());
        tutorProfileDTO.setWeakness(tutorApplication.getWeakness());
        tutorProfileDTO.setStrength(tutorApplication.getStrength());
        return tutorProfileDTO;
    }

    @Override
    public TutorProfileDTO getTutorProfileById(String id) {
        Tutor tutor = userTutorRepository.getUserById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Tutor not found", HttpStatus.NOT_FOUND));
        TutorApplication tutorApplication = tutorApplicationRepository.findLatestApprovedByTutorId(tutor.getId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(), "Application not found", HttpStatus.NOT_FOUND));
        TutorProfileDTO tutorProfileDTO = tutorMapper.toTutorProfileDto(tutor);
        tutorProfileDTO.setExperience(tutorApplication.getExperience());
        tutorProfileDTO.setWeakness(tutorApplication.getWeakness());
        tutorProfileDTO.setStrength(tutorApplication.getStrength());
        return tutorProfileDTO;
    }

    @Override
    @Transactional
    public TutorProfileDTO editTutor(String id, TutorProfileDTO tutor) {
        Tutor existingTutor = userTutorRepository.getUserById(id)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(), "Tutor not found", HttpStatus.NOT_FOUND));
        ZoneId vietnamZone = ZoneId.of(DateTimeConstant.VIETNAM_ZONE);
        if (tutor.getDateOfBirth() != null) {
            LocalDate birthDate = tutor.getDateOfBirth()
                    .atZone(vietnamZone)
                    .toLocalDate();
            LocalDate today = LocalDate.now(vietnamZone);
            int age = Period.between(birthDate, today).getYears();
            if (age < TutorConstant.MIN_AGE || age > TutorConstant.MAX_AGE) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Tutor age must be between " + TutorConstant.MIN_AGE + " and " + TutorConstant.MAX_AGE,
                        HttpStatus.BAD_REQUEST
                );
            }
            existingTutor.setDateOfBirth(tutor.getDateOfBirth());
        }
        existingTutor.setFirstName(tutor.getFirstName());
        existingTutor.setLastName(tutor.getLastName());
        existingTutor.setGender(tutor.getGender());
        existingTutor.setPhoneNumber(tutor.getPhoneNumber());
        existingTutor.setAddress(tutor.getAddress());
        existingTutor.setDescription(tutor.getDescription());
        existingTutor.setAvatar(tutor.getAvatar());
        TutorApplication tutorApplication = tutorApplicationRepository
                .findLatestApprovedByTutorId(existingTutor.getId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(), "Application not found", HttpStatus.NOT_FOUND));
        tutorApplication.setStrength(tutor.getStrength());
        tutorApplication.setWeakness(tutor.getWeakness());
        tutorApplication.setExperience(tutor.getExperience());
        tutorApplicationRepository.save(tutorApplication);
        userTutorRepository.save(existingTutor);
        TutorProfileDTO tutorProfileDTO = tutorMapper.toTutorProfileDto(existingTutor);
        tutorProfileDTO.setStrength(tutorApplication.getStrength());
        tutorProfileDTO.setWeakness(tutorApplication.getWeakness());
        tutorProfileDTO.setExperience(tutorApplication.getExperience());
        return tutorProfileDTO;
    }


    private Map<String, Object> buildParams(TutorFilterDTO filterCriteria) {
        Map<String, Object> params = new HashMap<>();
        if (filterCriteria != null) {
            params.put("q", filterCriteria.getName());
            params.put("subjectId", filterCriteria.getSubjectId());
            params.put("date", filterCriteria.getDate());
            params.put("startTime", filterCriteria.getStartHour());
            params.put("endTime", filterCriteria.getEndHour());
            params.put("minPrice", filterCriteria.getMinPrice());
            params.put("maxPrice", filterCriteria.getMaxPrice());
        }
        return params;
    }

    @Override
    public Page<TutorDTO> getTutors(TutorSearchDTO tutorSearchDTO, String sessionHeaderId) {
        var pageable = tutorSearchDTO.toPageable();
        var rawTutorIds = tutorRepository.getTutorIds(tutorSearchDTO.getFilter());
        if (rawTutorIds.isEmpty()) {
            return Page.empty(pageable);
        }
        var currentStudent = userStudentRepository.getUserByAccountId(UserUtil.getCurrentUserId());
        String studentId = currentStudent.getId();
        var tutors = tutorPersonalizedRankingComponent.rankTutorsForSearch(
                studentId,
                sessionHeaderId,
                rawTutorIds,
                buildParams(tutorSearchDTO.getFilter()),
                pageable
        );
        var tutorIds = tutors.getContent().stream()
                .map(Tutor::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        List<FavouriteTutor> favouriteTutors = favouriteTutorRepository.findFavouriteTutorsByStudentId(studentId, tutorIds);
        Map<String, List<FavouriteTutor>> favouriteTutorMap =
                favouriteTutors.stream()
                        .collect(Collectors.groupingBy(FavouriteTutor::getTutorId));
        var tutorSubjects = tutorSubjectRepository.getTutorSubjectsByTutorIds(tutorIds);
        var subjectIds = tutorSubjects.stream()
                .map(TutorSubject::getSubjectId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var subjects = subjectRepository.getSubjectByIds(subjectIds);
        Map<String, Subject> subjectMap = tutorSubjects.isEmpty() || subjects.isEmpty()
                ? Collections.emptyMap()
                : subjects.stream().collect(Collectors.toMap(Subject::getId, Function.identity()));
        Map<String, List<Subject>> tutorSubjectMap = tutorSubjects.isEmpty() || subjects.isEmpty()
                ? Collections.emptyMap()
                : tutorSubjects.stream()
                .collect(Collectors.groupingBy(
                        TutorSubject::getTutorId,
                        Collectors.mapping(s -> subjectMap.get(s.getSubjectId()), Collectors.toList())
                ));
        List<TutorDTO> result = tutors.getContent().stream()
                .map(t -> {
                    TutorDTO tutorDto = tutorMapper.from(t);
                    List<SubjectDTO> subjectsResult = tutorSubjectMap
                            .getOrDefault(t.getId(), Collections.emptyList())
                            .stream()
                            .map(subjectMapper::from)
                            .toList();
                    tutorDto.setSubjects(subjectsResult);
                    tutorDto.setScore(calculateScore(t));
                    boolean isSaved = favouriteTutorMap.containsKey(t.getId());
                    tutorDto.setSaved(isSaved);
                    return tutorDto;
                })
                .toList();
        return new PageImpl<>(result, pageable, tutors.getTotalElements());
    }

    @Override
    public Page<TutorDTO> getTutorsByStudentId(TutorSearchDTO tutorSearchDTO) {
        String accountStudentId = UserUtil.getCurrentUserId();
        String studentId = userStudentRepository.getUserByAccountId(accountStudentId).getId();
        var pageable = tutorSearchDTO.toPageable();
        var tutors = tutorRepository.getTutorsByStudentId(pageable, tutorSearchDTO.getFilter(), studentId);
        if (tutors.isEmpty()) {
            return Page.empty(pageable);
        }
        var tutorIds = tutors.getContent().stream()
                .map(Tutor::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var tutorSubjects = tutorSubjectRepository.getTutorSubjectsByTutorIds(tutorIds);
        var subjectIds = tutorSubjects.stream()
                .map(TutorSubject::getSubjectId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var subjects = subjectRepository.getSubjectByIds(subjectIds);
        Map<String, Subject> subjectMap = tutorSubjects.isEmpty() || subjects.isEmpty()
                ? Collections.emptyMap()
                : subjects.stream().collect(Collectors.toMap(Subject::getId, Function.identity()));
        Map<String, List<Subject>> tutorSubjectMap = tutorSubjects.isEmpty() || subjects.isEmpty()
                ? Collections.emptyMap()
                : tutorSubjects.stream()
                .collect(Collectors.groupingBy(
                        TutorSubject::getTutorId,
                        Collectors.mapping(s -> subjectMap.get(s.getSubjectId()), Collectors.toList())
                ));
        List<TutorDTO> result = tutors.getContent().stream()
                .map(t -> {
                    TutorDTO tutorDto = tutorMapper.from(t);
                    List<SubjectDTO> subjectsResult = tutorSubjectMap
                            .getOrDefault(t.getId(), Collections.emptyList())
                            .stream()
                            .map(subjectMapper::from)
                            .toList();
                    tutorDto.setSubjects(subjectsResult);
                    tutorDto.setScore(calculateScore(t));
                    return tutorDto;
                })
                .toList();
        return new PageImpl<>(result, pageable, tutors.getTotalElements());
    }

    @Override
    public Tutor getTutorPreviewById(String tutorId, String sessionHeaderId) {
        var tutor = userTutorRepository.getUserById(tutorId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Tutor not found", HttpStatus.NOT_FOUND));
        var student = userStudentRepository.getUserByAccountId(
                UserUtil.getCurrentUserId());
        if (student != null) {
            interactionPublisher.publish(student.getId(), tutorId, sessionHeaderId, UserEventType.VIEW_DETAIL, null);
        }
        return tutor;
    }

    @Override
    public TutorSessionDTO getTutorSessionById(String tutorId) {
        Tutor tutor = userTutorRepository.getUserById(tutorId).orElse(null);
        if (tutor == null) {
            tutor = userTutorRepository.getUserByAccountId(tutorId);
        }
        if (tutor == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), "Tutor not found", HttpStatus.NOT_FOUND);
        }
        var tutorSubjects = tutorSubjectRepository.getTutorSubjectsByTutorId(tutorId);
        var tutorSubjectIds = tutorSubjects.stream()
                .map(TutorSubject::getSubjectId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var subjectTutors = subjectRepository.getSubjectByIds(tutorSubjectIds);
        List<SubjectDTO> subjectDTOs = subjectTutors.stream().map(subjectMapper::from)
                .toList();
        var sessions = sessionRepository.findByTutorId(tutorId);
        var sessionSubjectIds = sessions.stream()
                .map(Session::getSubjectId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var subjectSession = subjectRepository.getSubjectByIds(sessionSubjectIds);
        Map<String, Subject> subjectMap = subjectSession.stream().collect(
                Collectors.toMap(Subject::getId, Function.identity()));
        List<SessionDTO> sessionDTOs = sessions.stream().map(s ->
                SessionDTO.builder().id(s.getId())
                        .name(s.getName())
                        .date(s.getDate())
                        .startHour(s.getStartHour())
                        .endHour(s.getEndHour())
                        .price(s.getPrice())
                        .subjectName(subjectMap.getOrDefault(s.getSubjectId(), Subject.builder().name(null).build()).getName())
                        .status(s.getStatus())
                        .build()).toList();

        return TutorSessionDTO.builder()
                .id(tutor.getId())
                .firstName(tutor.getFirstName())
                .lastName(tutor.getLastName())
                .avatar(tutor.getAvatar())
                .description(tutor.getDescription())
                .sessions(sessionDTOs)
                .subjects(subjectDTOs)
                .username(tutor.getUsername())
                .build();
    }

    @Override
    public TutorSubjectDTO getTutorSubjectById(String tutorId, String sessionHeaderId) {
        Tutor tutor = userTutorRepository.getUserById(tutorId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Tutor not found.", HttpStatus.NOT_FOUND));
        var tutorSubjects = tutorSubjectRepository.getTutorSubjectsByTutorId(tutorId);
        var tutorSubjectIds = tutorSubjects.stream()
                .map(TutorSubject::getSubjectId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var subjectTutors = subjectRepository.getSubjectByIds(tutorSubjectIds);
        List<SubjectDTO> subjectDTOs = subjectTutors.stream().map(subjectMapper::from)
                .toList();
        var student = userStudentRepository.getUserByAccountId(
                UserUtil.getCurrentUserId());

        if (student != null) {
            interactionPublisher.publish(student.getId(), tutorId, sessionHeaderId, UserEventType.VIEW_ITEM, null);
            String recoId = recommendationCacheSupporter.resolveRecommendationId(sessionHeaderId);
            if (StringUtils.hasText(recoId)) {
                Variant variant = abRouter.chooseVariant(student.getId());
                recommendClickRepository.save(RecommendClick.builder()
                        .userId(student.getId())
                        .variant(variant.name())
                        .campaignArn(tutorPersonalizedRankingComponent.resolvePrCampaignArn(student.getId()))
                        .recommendationId(recoId)
                        .itemId(tutorId)
                        .build());
            }
        }
        TutorApplication tutorApplication = tutorApplicationRepository.findLatestApprovedByTutorId(tutorId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),"Tutor not found.", HttpStatus.NOT_FOUND));
        List<Attachment> attachments = attachmentRepository.findByEntityIdAndType(tutorApplication.getId(), EntityType.TUTOR_APPLICATION);
        List<String> urlAttachments = attachments.stream().map(Attachment::getUrl).toList();
        return TutorSubjectDTO.builder()
                .id(tutor.getId())
                .firstName(tutor.getFirstName())
                .lastName(tutor.getLastName())
                .avatar(tutor.getAvatar())
                .description(tutor.getDescription())
                .subjects(subjectDTOs)
                .username(tutor.getUsername())
                .attachments(urlAttachments)
                .build();
    }

    @Override
    public TutorMetricsDTO getTutorMetrics(String tutorId) {
        var tutor = userTutorRepository.getUserById(tutorId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy gia sư", HttpStatus.NOT_FOUND));
        var metrics = tutorRecommendationMetricsComponent.getTodayMetrics(tutor.getId());
        return TutorMetricsDTO.builder()
                .tutorId(tutor.getId())
                .recommendedCount(metrics.recommendedCount())
                .boostedCount(metrics.boostedCount())
                .date(Instant.now())
                .build();
    }

    @Override
    public List<TutorDTO> getTopTutors(int limit) {
        int sanitizedLimit = limit <= 0 ? MIN_TOP_TUTOR_LIMIT : limit;
        if (sanitizedLimit < MIN_TOP_TUTOR_LIMIT || sanitizedLimit > MAX_TOP_TUTOR_LIMIT) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    String.format("Limit must be between %d and %d", MIN_TOP_TUTOR_LIMIT, MAX_TOP_TUTOR_LIMIT),
                    HttpStatus.BAD_REQUEST
            );
        }
        List<TutorStudentCountDTO> tutorStudentCounts = tutorRepository.getTopTutorsByStudentCount(sanitizedLimit);
        if (tutorStudentCounts.isEmpty()) {
            return Collections.emptyList();
        }
        Map<String, Long> studentCountByTutor = tutorStudentCounts.stream()
                .collect(Collectors.toMap(
                        TutorStudentCountDTO::getTutorId,
                        TutorStudentCountDTO::getStudentCount,
                        (a, b) -> a,
                        LinkedHashMap::new
                ));
        List<Tutor> tutors = studentCountByTutor.keySet().stream()
                .map(tutorId -> userTutorRepository.getUserById(tutorId).orElse(null))
                .filter(Objects::nonNull)
                .toList();
        if (tutors.isEmpty()) {
            return Collections.emptyList();
        }
        var tutorIds = tutors.stream()
                .map(Tutor::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var tutorSubjects = tutorSubjectRepository.getTutorSubjectsByTutorIds(tutorIds);
        var subjectIds = tutorSubjects.stream()
                .map(TutorSubject::getSubjectId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var subjects = subjectRepository.getSubjectByIds(subjectIds);
        Map<String, Subject> subjectMap = tutorSubjects.isEmpty() || subjects.isEmpty()
                ? Collections.emptyMap()
                : subjects.stream().collect(Collectors.toMap(Subject::getId, Function.identity()));
        Map<String, List<Subject>> tutorSubjectMap = tutorSubjects.isEmpty() || subjects.isEmpty()
                ? Collections.emptyMap()
                : tutorSubjects.stream()
                .collect(Collectors.groupingBy(
                        TutorSubject::getTutorId,
                        Collectors.mapping(ts -> subjectMap.get(ts.getSubjectId()), Collectors.toList())
                ));
        return tutors.stream()
                .map(tutor -> {
                    tutor.setStudentCount(studentCountByTutor.getOrDefault(tutor.getId(), 0L));
                    TutorDTO tutorDto = tutorMapper.from(tutor);
                    List<SubjectDTO> subjectsResult = tutorSubjectMap
                            .getOrDefault(tutor.getId(), Collections.emptyList())
                            .stream()
                            .filter(Objects::nonNull)
                            .map(subjectMapper::from)
                            .toList();
                    tutorDto.setSubjects(subjectsResult);
                    tutorDto.setScore(calculateScore(tutor));
                    tutorDto.setStudentCount(studentCountByTutor.getOrDefault(tutor.getId(), 0L));
                    return tutorDto;
                })
                .toList();
    }

    @Override
    public List<TutorDTO> getTopFavouriteTutors(int limit) {
        int sanitizedLimit = limit <= 0 ? MIN_TOP_TUTOR_LIMIT : limit;
        if (sanitizedLimit < MIN_TOP_TUTOR_LIMIT || sanitizedLimit > MAX_TOP_TUTOR_LIMIT) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    String.format("Limit must be between %d and %d", MIN_TOP_TUTOR_LIMIT, MAX_TOP_TUTOR_LIMIT),
                    HttpStatus.BAD_REQUEST
            );
        }
        List<TutorFavouriteCountDTO> favouriteCounts = favouriteTutorRepository.getTopTutorsByFavouriteCount(sanitizedLimit);
        if (favouriteCounts.isEmpty()) {
            return Collections.emptyList();
        }
        Map<String, Long> favouriteCountByTutor = favouriteCounts.stream()
                .collect(Collectors.toMap(
                        TutorFavouriteCountDTO::getTutorId,
                        TutorFavouriteCountDTO::getFavouriteCount,
                        (a, b) -> a,
                        LinkedHashMap::new
                ));
        List<Tutor> tutors = favouriteCountByTutor.keySet().stream()
                .map(tutorId -> userTutorRepository.getUserById(tutorId).orElse(null))
                .filter(Objects::nonNull)
                .toList();
        if (tutors.isEmpty()) {
            return Collections.emptyList();
        }
        var tutorIds = tutors.stream()
                .map(Tutor::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var tutorSubjects = tutorSubjectRepository.getTutorSubjectsByTutorIds(tutorIds);
        var subjectIds = tutorSubjects.stream()
                .map(TutorSubject::getSubjectId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        var subjects = subjectRepository.getSubjectByIds(subjectIds);
        Map<String, Subject> subjectMap = tutorSubjects.isEmpty() || subjects.isEmpty()
                ? Collections.emptyMap()
                : subjects.stream().collect(Collectors.toMap(Subject::getId, Function.identity()));
        Map<String, List<Subject>> tutorSubjectMap = tutorSubjects.isEmpty() || subjects.isEmpty()
                ? Collections.emptyMap()
                : tutorSubjects.stream()
                .collect(Collectors.groupingBy(
                        TutorSubject::getTutorId,
                        Collectors.mapping(ts -> subjectMap.get(ts.getSubjectId()), Collectors.toList())
                ));
        return tutors.stream()
                .map(tutor -> {
                    tutor.setFavouriteCount(favouriteCountByTutor.getOrDefault(tutor.getId(), 0L));
                    TutorDTO tutorDto = tutorMapper.from(tutor);
                    List<SubjectDTO> subjectsResult = tutorSubjectMap
                            .getOrDefault(tutor.getId(), Collections.emptyList())
                            .stream()
                            .filter(Objects::nonNull)
                            .map(subjectMapper::from)
                            .toList();
                    tutorDto.setSubjects(subjectsResult);
                    tutorDto.setScore(calculateScore(tutor));
                    tutorDto.setFavouriteCount(favouriteCountByTutor.getOrDefault(tutor.getId(), 0L));
                    return tutorDto;
                })
                .toList();
    }

    private double calculateScore(Tutor tutor) {
        double averageRating = tutor.getAverageRating() == null ? 0D : tutor.getAverageRating();
        long reviewCount = tutor.getReviewCount() == null ? 0L : tutor.getReviewCount();
        int boostWeight = tutor.getSubscriptionBoostWeight() == null ? 0 : tutor.getSubscriptionBoostWeight();

        return (averageRating * 10) + (reviewCount * 0.5) + (boostWeight * 5);
    }

    @Override
    public Page<TutorPayrollDTO> getTutorPayrolls(TutorPayrollSearchDTO searchDTO) {
        TutorPayrollSearchDTO effectiveSearch = searchDTO == null ? new TutorPayrollSearchDTO() : searchDTO;
        TutorPayrollFilterDTO filter = effectiveSearch.getFilter();
        int targetMonth;
        int targetYear;
        YearMonth now = YearMonth.now();
        if (filter == null) {
            targetMonth = now.getMonthValue();
            targetYear = now.getYear();
        } else {
            targetMonth = filter.getMonth() == null ? now.getMonthValue() : filter.getMonth();
            targetYear = filter.getYear() == null ? now.getYear() : filter.getYear();
        }
        if (targetMonth < 1 || targetMonth > 12) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Tháng không hợp lệ",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (targetYear < 1) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Năm không hợp lệ",
                    HttpStatus.BAD_REQUEST
            );
        }
        YearMonth yearMonth = YearMonth.of(targetYear, targetMonth);
        LocalDate startOfMonth = yearMonth.atDay(1);
        LocalDate endOfMonth = yearMonth.atEndOfMonth();
        String keyword = filter == null ? null : filter.getKeyword();
        var pageable = effectiveSearch.toPageable();
        Page<Tutor> tutors = tutorRepository.findTutorsReadyForPayroll(startOfMonth, endOfMonth, pageable, keyword);
        if (tutors.isEmpty()) {
            return Page.empty(pageable);
        }
        Set<String> tutorIds = tutors.getContent().stream()
                .map(Tutor::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (tutorIds.isEmpty()) {
            return Page.empty(pageable);
        }
        Map<String, BigDecimal> totals = sessionRepository.sumCompletedSessionPriceByTutorIds(
                tutorIds,
                startOfMonth,
                endOfMonth
        );
        return tutors.map(tutor -> mapToTutorPayrollDTO(tutor, totals));
    }

    private TutorPayrollDTO mapToTutorPayrollDTO(
            Tutor tutor,
            Map<String, BigDecimal> totals
    ) {
        BigDecimal amount = totals.getOrDefault(tutor.getId(), BigDecimal.ZERO);
        return TutorPayrollDTO.builder()
                .tutorId(tutor.getId())
                .firstName(tutor.getFirstName())
                .lastName(tutor.getLastName())
                .avatar(tutor.getAvatar())
                .totalAmount(amount)
                .build();
    }

    public String getAvatar() {
        String accountId = UserUtil.getCurrentUserId();
        Tutor tutor = userTutorRepository.getUserByAccountId(accountId);
        if(tutor == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), "Tutor not found", HttpStatus.NOT_FOUND);
        }
        return tutor.getAvatar();
    }
}
