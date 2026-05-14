package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.auth.ChangePasswordDTO;
import com.vn.edufy.business.dto.auth.RegisterDTO;
import com.vn.edufy.business.dto.auth.ResetPasswordDTO;


public interface AuthStrategyService {
    void registerUser(RegisterDTO registerdto);
    void resetPassword(ResetPasswordDTO resetPasswordDTO);
    void changePassword(ChangePasswordDTO changePassword);
}
