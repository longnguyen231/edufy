package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.common.UserPreferenceDTO;

import java.util.List;

public interface PreferenceService {
    UserPreferenceDTO getStudentPreferences(String accountId);
    UserPreferenceDTO getTutorPreferences(String accountId);
    UserPreferenceDTO updateStudentPreferences(String accountId, List<String> subjectIds);
    UserPreferenceDTO updateTutorPreferences(String accountId, List<String> subjectIds);
}
