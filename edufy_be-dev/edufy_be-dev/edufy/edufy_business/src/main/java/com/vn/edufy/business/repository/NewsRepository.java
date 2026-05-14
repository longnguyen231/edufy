package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.News;
import com.vn.edufy.business.dto.news.AdminNewsFilterDTO;
import com.vn.edufy.business.dto.news.PublicNewsFilterDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

public interface NewsRepository {
    News save(News news);

    Optional<News> findById(String id);
    Optional<News> findByIdIncludingDeleted(String id);

    Optional<News> findBySlug(String slug);

    void deleteById(String id);
    void hardDelete(String id);
    void restore(String id);

    Page<News> searchForAdmin(AdminNewsFilterDTO filter, Pageable pageable);

    Page<News> searchPublished(PublicNewsFilterDTO filter, Pageable pageable);
}
