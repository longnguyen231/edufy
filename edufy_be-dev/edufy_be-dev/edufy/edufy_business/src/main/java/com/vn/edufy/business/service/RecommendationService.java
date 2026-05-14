package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.dto.aws.UserEvent;

import java.io.IOException;
import java.util.List;

public interface RecommendationService {
    List<Tutor> getRecommendedTutors(String studentAccId, String sessionHeaderId) throws Exception;
    void putEvents(UserEvent userEvent) throws IOException;
}
