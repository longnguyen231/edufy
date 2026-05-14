package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.tutor.TutorApplicationAdminResponse;
import java.util.List;

public interface TutorApplicationAdminService {
    List<TutorApplicationAdminResponse> findAll();
    byte[] exportAll();
}
