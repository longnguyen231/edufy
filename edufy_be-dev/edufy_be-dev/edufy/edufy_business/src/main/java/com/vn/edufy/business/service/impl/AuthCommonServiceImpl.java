package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.dto.auth.AuthorizationCodeDTO;
import com.vn.edufy.business.dto.auth.LogoutDTO;
import com.vn.edufy.business.dto.token.RefreshTokenDTO;
import com.vn.edufy.business.dto.token.TokenDTO;
import com.vn.edufy.business.repository.AuthRepository;
import com.vn.edufy.business.repository.StudentRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.AuthCommonService;
import com.vn.edufy.common.util.EmailUtil;
import com.vn.edufy.common.util.TokenUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthCommonServiceImpl implements AuthCommonService {
    private final AuthRepository authRepository;
    private final StudentRepository studentRepository;
    private final UserRepository<Student> userRepository;
    private final JwtDecoder jwtDecoder;
    private final StudentImporterComponent studentImporterComponent;

    @Override
    public TokenDTO refreshToken(RefreshTokenDTO refreshToken) {
        return authRepository.refreshToken(refreshToken);
    }

    public TokenDTO getToken(AuthorizationCodeDTO authorizationCode) {
        var token = authRepository.getToken(authorizationCode);
        var profile = TokenUtil.getUserInfo(token.getAccessToken(), jwtDecoder);
        boolean isStudent = profile.getRoles().stream()
                .anyMatch(role -> role.equals("student"));
        if (isStudent && !studentRepository.isUserExist(profile.getSid())) {
            Student student = Student.builder()
                    .accountId(profile.getSid())
                    .firstName(profile.getFamilyName())
                    .lastName(profile.getGivenName())
                    .username(EmailUtil.getUsernameFromEmail(profile.getEmail()))
                    .email(profile.getEmail())
                    .verified(true)
                    .build();
            var savedStudent = userRepository.save(student);
            if (savedStudent != null) {
                studentImporterComponent.insert(savedStudent);
            }
        }
        return token;
    }

    @Override
    public void logout(LogoutDTO logoutDTO) {
        authRepository.logout(logoutDTO);
    }
}
