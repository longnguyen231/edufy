package com.vn.edufy.business.mapper;

import com.vn.edufy.business.domain.Admin;
import com.vn.edufy.business.dto.auth.RegisterDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AdminMapper {
    Admin to(RegisterDTO dto);
}
