package com.vn.edufy.business.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Admin;
import com.vn.edufy.business.domain.News;
import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.dto.news.*;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.repository.NewsRepository;
import com.vn.edufy.business.service.NewsService;
import com.vn.edufy.business.service.RecycleBinService;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.news.NewsStatus;
import com.vn.edufy.common.util.SlugUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class NewsServiceImpl implements NewsService {

    private static final Map<NewsStatus, Set<NewsStatus>> ALLOWED_STATUS_TRANSITIONS = Map.of(
            NewsStatus.DRAFT, Set.of(NewsStatus.PUBLISHED, NewsStatus.ARCHIVED),
            NewsStatus.PUBLISHED, Set.of(NewsStatus.ARCHIVED),
            NewsStatus.ARCHIVED, Set.of(NewsStatus.PUBLISHED)
    );

    private final NewsRepository newsRepository;
    private final ExcelExportPort excelExportPort;
    private final RecycleBinService recycleBinService;
    private final ObjectMapper objectMapper;
    private static final int EXPORT_BATCH = 2000;

    @Override
    @Transactional(readOnly = true)
    public Page<News> searchAdmin(AdminNewsSearchDTO searchDTO) {
        Pageable pageable = resolvePageable(searchDTO);
        return newsRepository.searchForAdmin(
                Optional.ofNullable(searchDTO).map(AdminNewsSearchDTO::getFilter).orElse(null),
                pageable
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Page<News> searchPublished(PublicNewsSearchDTO searchDTO) {
        Pageable pageable = resolvePageable(searchDTO);
        return newsRepository.searchPublished(
                Optional.ofNullable(searchDTO).map(PublicNewsSearchDTO::getFilter).orElse(null),
                pageable
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AdminNewsSummaryViewDTO> searchAdminViews(AdminNewsSearchDTO searchDTO) {
        return searchAdmin(searchDTO)
                .map(this::toSummaryView);
    }

    @Override
    @Transactional(readOnly = true)
    public News getAdminDetail(String id) {
        return newsRepository.findById(id)
                .filter(news -> !Boolean.TRUE.equals(news.getIsDeleted()))
                .orElseThrow(() -> notFoundException("News not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public AdminNewsDetailViewDTO getAdminDetailView(String id) {
        return toDetailView(getAdminDetail(id));
    }

    @Override
    @Transactional(readOnly = true)
    public News getPublishedBySlug(String slug) {
        if (!StringUtils.hasText(slug)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Slug không được để trống.", HttpStatus.BAD_REQUEST);
        }
        return newsRepository.findBySlug(slug)
                .filter(news -> !Boolean.TRUE.equals(news.getIsDeleted()))
                .filter(news -> news.getStatus() == NewsStatus.PUBLISHED)
                .orElseThrow(() -> notFoundException("Published news not found with slug: " + slug));
    }

    @Override
    public News createNews(NewsCreateCommandDTO command, Admin author) {
        validateCreateCommand(command, author);
        String slug = resolveSlug(command.getSlug(), command.getTitle());
        ensureSlugUnique(slug, null);

        Instant now = Instant.now();
        News news = News.builder()
                .title(command.getTitle().trim())
                .slug(slug)
                .summary(command.getSummary())
                .contentHtml(command.getContentHtml())
                .thumbnailUrl(command.getThumbnailUrl())
                .status(NewsStatus.DRAFT)
                .publishedAt(null)
                .isFeatured(Boolean.TRUE.equals(command.getIsFeatured()))
                .authorId(author.getId())
                .createdDate(now)
                .lastModifiedDate(now)
                .build();
        return newsRepository.save(news);
    }

    @Override
    public News updateNews(String id, NewsUpdateCommandDTO command, Admin author) {
        validateUpdateCommand(command, author);
        News existing = getAdminDetail(id);

        String newTitle = command.getTitle();
        if (StringUtils.hasText(newTitle)) {
            existing.setTitle(newTitle.trim());
        }

        String targetSlug;
        if (StringUtils.hasText(command.getSlug())) {
            targetSlug = resolveSlug(command.getSlug(), command.getSlug());
        } else if (StringUtils.hasText(command.getTitle())) {
            targetSlug = resolveSlug(command.getTitle(), command.getTitle());
        } else {
            targetSlug = existing.getSlug();
        }

        if (!targetSlug.equals(existing.getSlug())) {
            ensureSlugUnique(targetSlug, existing.getId());
            existing.setSlug(targetSlug);
        }

        if (command.getSummary() != null) {
            existing.setSummary(command.getSummary());
        }
        if (command.getContentHtml() != null) {
            existing.setContentHtml(command.getContentHtml());
        }
        if (command.getThumbnailUrl() != null) {
            existing.setThumbnailUrl(command.getThumbnailUrl());
        }
        existing.setLastModifiedDate(Instant.now());
        return newsRepository.save(existing);
    }

    @Override
    public void changeStatus(String id, NewsStatus newStatus) {
        if (newStatus == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Cần chọn trạng thái bài viết.", HttpStatus.BAD_REQUEST);
        }
        News news = getAdminDetail(id);
        if (news.getStatus() == newStatus) {
            return;
        }
        validateStatusTransition(news.getStatus(), newStatus);
        news.setStatus(newStatus);
        if (newStatus == NewsStatus.PUBLISHED) {
            if (news.getPublishedAt() == null) {
                news.setPublishedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
            }
        } else {
            news.setPublishedAt(null);
        }
        news.setLastModifiedDate(Instant.now());
        newsRepository.save(news);
    }

    @Override
    public void toggleFeatured(String id, boolean isFeatured) {
        News news = getAdminDetail(id);
        news.setIsFeatured(isFeatured);
        news.setLastModifiedDate(Instant.now());
        newsRepository.save(news);
    }

    @Override
    public RecycleBinRecord deleteNews(String id, DeletionMetadataDTO metadata) {
        News news = getAdminDetail(id);
        news.setIsDeleted(true);
        news.setLastModifiedDate(Instant.now());
        newsRepository.save(news);
        return recycleBinService.softDelete(metadata, new RecycleBinService.SnapshotData(
                toJson(news),
                null
        ));
    }

    @Override
    public News restoreNews(String id) {
        News news = newsRepository.findById(id)
                .orElseThrow(() -> notFoundException("News not found with id: " + id));
        if (Boolean.TRUE.equals(news.getIsDeleted())) {
            news.setIsDeleted(false);
            news.setLastModifiedDate(Instant.now());
            newsRepository.save(news);
        }
        return news;
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] exportNews(AdminNewsSearchDTO searchDTO) {
        AdminNewsSearchDTO working = searchDTO != null ? searchDTO : new AdminNewsSearchDTO();
        if (working.getFilter() == null) {
            working.setFilter(new AdminNewsFilterDTO());
        }
        int page = 0;
        java.util.List<java.util.List<Object>> rows = new java.util.ArrayList<>();
        Page<News> result;
        do {
            working.setPage(page);
            working.setSize(EXPORT_BATCH);
            result = searchAdmin(working);
            result.getContent().forEach(n -> rows.add(java.util.List.of(
                    n.getId(),
                    n.getTitle(),
                    n.getSlug(),
                    n.getStatus() != null ? n.getStatus().name() : null,
                    n.getIsFeatured(),
                    n.getPublishedAt(),
                    n.getCreatedDate(),
                    n.getLastModifiedDate(),
                    n.getAuthorId()
            )));
            page++;
        } while (result.hasNext());

        var columns = java.util.List.of(
                ExcelExportPort.Column.builder().header("News ID").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Title").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Slug").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Status").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Featured").type(ExcelExportPort.ColumnType.TEXT).build(),
                ExcelExportPort.Column.builder().header("Published At").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Created Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Last Modified Date").type(ExcelExportPort.ColumnType.DATE_TIME).build(),
                ExcelExportPort.Column.builder().header("Author ID").type(ExcelExportPort.ColumnType.TEXT).build()
        );

        return excelExportPort.exportRevenueReport(ExcelExportPort.ExcelExportRequest.builder()
                .fileName("news.xlsx")
                .sheetName("News")
                .title("Báo cáo tin tức")
                .companyName("Edufy")
                .reportPeriod("Tất cả thời gian")
                .columns(columns)
                .rows(new java.util.ArrayList<>(rows))
                .build());
    }

    private Pageable resolvePageable(Object searchDTO) {
        if (searchDTO instanceof AdminNewsSearchDTO adminSearchDTO) {
            return adminSearchDTO.toPageable();
        }
        if (searchDTO instanceof PublicNewsSearchDTO publicSearchDTO) {
            return publicSearchDTO.toPageable();
        }
        return PageRequest.of(0, 20);
    }

    private void validateCreateCommand(NewsCreateCommandDTO command, Admin author) {
        if (command == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Thiếu thông tin tạo bài viết.", HttpStatus.BAD_REQUEST);
        }
        if (author == null || !StringUtils.hasText(author.getId())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Thiếu thông tin tác giả.", HttpStatus.BAD_REQUEST);
        }
        if (!StringUtils.hasText(command.getTitle())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Tiêu đề là bắt buộc.", HttpStatus.BAD_REQUEST);
        }
    }

    private void validateUpdateCommand(NewsUpdateCommandDTO command, Admin author) {
        if (command == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Thiếu thông tin cập nhật bài viết.", HttpStatus.BAD_REQUEST);
        }
        if (author == null || !StringUtils.hasText(author.getId())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Thiếu thông tin tác giả.", HttpStatus.BAD_REQUEST);
        }
    }

    private void ensureSlugUnique(String slug, String excludeId) {
        newsRepository.findBySlug(slug)
                .filter(existing -> !existing.getId().equals(excludeId))
                .ifPresent(existing -> {
                    throw new BusinessException(
                            HttpStatus.CONFLICT.value(),
                            "Slug đã tồn tại: " + slug,
                            HttpStatus.CONFLICT
                    );
                });
    }

    private String resolveSlug(String providedSlug, String fallbackTitle) {
        String source = StringUtils.hasText(providedSlug) ? providedSlug : fallbackTitle;
        String slug = StringUtils.hasText(source) ? SlugUtil.slugify(source) : null;
        if (!StringUtils.hasText(slug)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Không tạo được slug hợp lệ.", HttpStatus.BAD_REQUEST);
        }
        return slug;
    }

    private void validateStatusTransition(NewsStatus current, NewsStatus target) {
        Set<NewsStatus> allowed = ALLOWED_STATUS_TRANSITIONS.get(current);
        if (allowed == null || !allowed.contains(target)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    String.format("Chuyển trạng thái không hợp lệ từ %s sang %s.", current, target),
                    HttpStatus.BAD_REQUEST
            );
        }
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private BusinessException notFoundException(String message) {
        return new BusinessException(HttpStatus.NOT_FOUND.value(), message, HttpStatus.NOT_FOUND);
    }

    private AdminNewsSummaryViewDTO toSummaryView(News news) {
        return AdminNewsSummaryViewDTO.builder()
                .id(news.getId())
                .title(news.getTitle())
                .slug(news.getSlug())
                .summary(news.getSummary())
                .status(news.getStatus())
                .isFeatured(news.getIsFeatured())
                .publishedAt(toLocalDateTime(news.getPublishedAt()))
                .createdAt(toLocalDateTime(news.getCreatedDate()))
                .updatedAt(toLocalDateTime(news.getLastModifiedDate()))
                .thumbnailUrl(news.getThumbnailUrl())
                .authorId(news.getAuthorId())
                .build();
    }

    private AdminNewsDetailViewDTO toDetailView(News news) {
        return AdminNewsDetailViewDTO.builder()
                .id(news.getId())
                .title(news.getTitle())
                .slug(news.getSlug())
                .summary(news.getSummary())
                .contentHtml(news.getContentHtml())
                .thumbnailUrl(news.getThumbnailUrl())
                .status(news.getStatus())
                .isFeatured(news.getIsFeatured())
                .publishedAt(toLocalDateTime(news.getPublishedAt()))
                .createdAt(toLocalDateTime(news.getCreatedDate()))
                .updatedAt(toLocalDateTime(news.getLastModifiedDate()))
                .authorId(news.getAuthorId())
                .build();
    }

    private LocalDateTime toLocalDateTime(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Instant instant) {
            return LocalDateTime.ofInstant(instant, DateTimeConstant.VIETNAM_ZONE_ID);
        }
        if (value instanceof LocalDateTime localDateTime) {
            return localDateTime;
        }
        return null;
    }
}
