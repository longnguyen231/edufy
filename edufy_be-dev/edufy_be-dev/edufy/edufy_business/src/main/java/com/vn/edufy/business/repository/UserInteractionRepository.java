package com.vn.edufy.business.repository;

public interface UserInteractionRepository {
    void saveUserInteraction(String studentId, String tutorId, String interactionData);
}
