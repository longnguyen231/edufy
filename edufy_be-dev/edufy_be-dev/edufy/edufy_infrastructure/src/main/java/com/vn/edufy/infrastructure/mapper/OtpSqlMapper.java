package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.Otp;
import com.vn.edufy.infrastructure.entity.OtpSql;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface OtpSqlMapper {
    OtpSql to(Otp otp);

    Otp from(OtpSql otpSql);
}
