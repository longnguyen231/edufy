package com.vn.edufy.application.mapper.news;

import com.vn.common_core.model.BasePaginatedData;
import com.vn.edufy.application.dto.request.admin.news.AdminNewsFilterRequestDTO;
import com.vn.edufy.application.dto.request.news.NewsCreateRequestDTO;
import com.vn.edufy.application.dto.request.news.NewsUpdateRequestDTO;
import com.vn.edufy.application.dto.request.news.PublicNewsFilterRequestDTO;
import com.vn.edufy.application.dto.response.news.AdminNewsDetailResponseDTO;
import com.vn.edufy.application.dto.response.news.AdminNewsSummaryResponseDTO;
import com.vn.edufy.application.dto.response.news.PublicNewsDetailResponseDTO;
import com.vn.edufy.application.dto.response.news.PublicNewsSummaryResponseDTO;
import com.vn.edufy.business.domain.News;
import com.vn.edufy.business.dto.news.AdminNewsDetailViewDTO;
import com.vn.edufy.business.dto.news.AdminNewsSummaryViewDTO;
import com.vn.edufy.business.dto.news.*;
import com.vn.edufy.business.dto.news.NewsUpdateCommandDTO;
import com.vn.edufy.common.constant.DateTimeConstant;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;

@Mapper(componentModel = "spring")
public interface NewsReqResMapper {

    NewsCreateCommandDTO toCreateCommand(NewsCreateRequestDTO request);

    NewsUpdateCommandDTO toUpdateCommand(NewsUpdateRequestDTO request);

    @Mapping(target = "createdAt", expression = "java(toLocalDateTime(news.getCreatedDate()))")
    @Mapping(target = "updatedAt", expression = "java(toLocalDateTime(news.getLastModifiedDate()))")
    AdminNewsSummaryResponseDTO toAdminSummary(News news);

    @Mapping(target = "createdAt", source = "createdAt")
    @Mapping(target = "updatedAt", source = "updatedAt")
    AdminNewsSummaryResponseDTO toAdminSummary(AdminNewsSummaryViewDTO view);

    @Mapping(target = "createdAt", expression = "java(toLocalDateTime(news.getCreatedDate()))")
    @Mapping(target = "updatedAt", expression = "java(toLocalDateTime(news.getLastModifiedDate()))")
    AdminNewsDetailResponseDTO toAdminDetail(News news);

    @Mapping(target = "createdAt", source = "createdAt")
    @Mapping(target = "updatedAt", source = "updatedAt")
    AdminNewsDetailResponseDTO toAdminDetail(AdminNewsDetailViewDTO view);

    PublicNewsSummaryResponseDTO toPublicSummary(News news);

    PublicNewsDetailResponseDTO toPublicDetail(News news);

    AdminNewsFilterDTO toAdminFilter(AdminNewsFilterRequestDTO request);

    PublicNewsFilterDTO toPublicFilter(PublicNewsFilterRequestDTO request);

    default AdminNewsSearchDTO toAdminSearchDTO(AdminNewsFilterRequestDTO request) {
        AdminNewsSearchDTO dto = new AdminNewsSearchDTO();
        dto.setFilter(toAdminFilter(request));
        if (request != null) {
            applyPagination(dto, request.getPage(), request.getSize());
            applySort(dto, request.getSort(), "createdDate", "desc");
        }
        return dto;
    }

    default PublicNewsSearchDTO toPublicSearchDTO(PublicNewsFilterRequestDTO request) {
        PublicNewsSearchDTO dto = new PublicNewsSearchDTO();
        dto.setFilter(toPublicFilter(request));
        if (request != null) {
            applyPagination(dto, request.getPage(), request.getSize());
            applySort(dto, request.getSort(), "publishedAt", "desc");
        }
        return dto;
    }

    private void applyPagination(BasePaginatedData<?> dto, Integer page, Integer size) {
        if (dto == null) {
            return;
        }
        if (page != null && page >= 0) {
            dto.setPage(page);
        }
        if (size != null && size > 0) {
            dto.setSize(size);
        }
    }

    private void applySort(BasePaginatedData<?> dto, String rawSort, String defaultField, String defaultDir) {
        if (dto == null) {
            return;
        }
        String field = normalizeSortField(rawSort);
        String direction = extractDirection(rawSort);
        if (field == null) {
            field = defaultField;
        }
        if (direction == null) {
            direction = defaultDir;
        }
        dto.setSortBy(field);
        dto.setSortDir(direction);
    }

    private String normalizeSortField(String rawSort) {
        if (!StringUtils.hasText(rawSort)) {
            return null;
        }
        String[] parts = rawSort.split(",");
        if (parts.length == 0) {
            return null;
        }
        String candidate = parts[0].trim().toLowerCase(Locale.ROOT);
        return SORT_FIELD_ALIASES.get(candidate);
    }

    private String extractDirection(String rawSort) {
        if (!StringUtils.hasText(rawSort)) {
            return null;
        }
        String[] parts = rawSort.split(",");
        if (parts.length < 2) {
            return null;
        }
        String dir = parts[1].trim();
        if ("asc".equalsIgnoreCase(dir)) {
            return "asc";
        }
        if ("desc".equalsIgnoreCase(dir)) {
            return "desc";
        }
        return null;
    }

    default LocalDateTime toLocalDateTime(Instant value) {
        return value == null ? null : LocalDateTime.ofInstant(value, DateTimeConstant.VIETNAM_ZONE_ID);
    }

    Map<String, String> SORT_FIELD_ALIASES = Map.ofEntries(
            Map.entry("createddate", "createdDate"),
            Map.entry("createdat", "createdDate"),
            Map.entry("updatedat", "lastModifiedDate"),
            Map.entry("lastmodifieddate", "lastModifiedDate"),
            Map.entry("publishedat", "publishedAt"),
            Map.entry("title", "title"),
            Map.entry("status", "status"),
            Map.entry("isfeatured", "isFeatured")
    );
}
