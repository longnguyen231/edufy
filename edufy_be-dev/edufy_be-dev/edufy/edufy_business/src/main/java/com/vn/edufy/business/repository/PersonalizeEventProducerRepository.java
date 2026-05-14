package com.vn.edufy.business.repository;

import com.vn.edufy.business.dto.aws.UserEvent;

public interface PersonalizeEventProducerRepository {

    void publishUserEvent(UserEvent userEvent);
}
