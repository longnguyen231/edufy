package com.vn.edufy.application.mapper.admin;

import com.vn.edufy.application.dto.admin.command.AdminSessionStatusUpdateCommandDTO;
import com.vn.edufy.business.dto.admin.command.SessionStatusUpdateDomainCommandDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface AdminSessionMapper {

    @Mapping(target = "sessionId", source = "sessionId")
    @Mapping(target = "targetStatus", source = "targetStatus")
    @Mapping(target = "reason", source = "reason")
    @Mapping(target = "adminId", source = "adminId")
    @Mapping(target = "metadata", source = "metadata")
    SessionStatusUpdateDomainCommandDTO toDomainCommand(AdminSessionStatusUpdateCommandDTO request);
}
