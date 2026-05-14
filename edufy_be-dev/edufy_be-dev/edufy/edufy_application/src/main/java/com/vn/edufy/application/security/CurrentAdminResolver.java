//package com.vn.edufy.application.security;
//
//import com.vn.common_core.exception.BusinessException;
//import com.vn.edufy.business.domain.Admin;
//import com.vn.edufy.business.repository.UserRepository;
//import lombok.RequiredArgsConstructor;
//import org.springframework.beans.factory.annotation.Qualifier;
//import org.springframework.http.HttpStatus;
//import org.springframework.security.core.Authentication;
//import org.springframework.security.core.context.SecurityContextHolder;
//import org.springframework.security.oauth2.jwt.Jwt;
//import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
//import org.springframework.stereotype.Component;
//import org.springframework.util.StringUtils;
//
//@Component
//@RequiredArgsConstructor
//public class CurrentAdminResolver {
//
//    @Qualifier("adminRepositoryImpl")
//    private final UserRepository<Admin> adminRepository;
//
//    public Admin getCurrentAdmin() {
//        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
//        if (!(authentication instanceof JwtAuthenticationToken jwtAuthenticationToken) || !authentication.isAuthenticated()) {
//            throw unauthorized("Authentication is required.");
//        }
//
//        Jwt jwt = jwtAuthenticationToken.getToken();
//        String accountId = jwt.getSubject();
//        if (!StringUtils.hasText(accountId)) {
//            throw unauthorized("Unable to resolve account id from token.");
//        }
//
//        Admin admin = adminRepository.getUserByAccountId(accountId);
//        if (admin == null) {
//            throw unauthorized("Admin profile not found for current user.");
//        }
//        return admin;
//    }
//
//    private BusinessException unauthorized(String message) {
//        return new BusinessException(HttpStatus.UNAUTHORIZED.value(), message, HttpStatus.UNAUTHORIZED);
//    }
//}


package com.vn.edufy.application.security;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Admin;
import com.vn.edufy.business.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
@RequiredArgsConstructor
public class CurrentAdminResolver {

    @Qualifier("adminRepositoryImpl")
    private final UserRepository<Admin> adminRepository;

    private static final String DEV_ADMIN_ID = "14391240-3ce1-4e48-8479-0e0e0b005025";

    public Admin getCurrentAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken jwtAuthenticationToken)
                || !authentication.isAuthenticated()) {
            return adminRepository.getUserById(DEV_ADMIN_ID)
                    .orElseThrow(() -> unauthorized("Dev admin not found. Please insert dev admin in DB."));
        }

        Jwt jwt = jwtAuthenticationToken.getToken();
        String accountId = jwt.getSubject();
        if (!StringUtils.hasText(accountId)) {
            throw unauthorized("Unable to resolve account id from token.");
        }

        Admin admin = adminRepository.getUserByAccountId(accountId);
        if (admin == null) {
            throw unauthorized("Admin profile not found for current user.");
        }
        return admin;
    }

    private BusinessException unauthorized(String message) {
        return new BusinessException(HttpStatus.UNAUTHORIZED.value(), message, HttpStatus.UNAUTHORIZED);
    }
}
