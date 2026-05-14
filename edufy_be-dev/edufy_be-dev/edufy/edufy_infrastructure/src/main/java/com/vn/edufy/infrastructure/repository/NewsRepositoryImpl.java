package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.News;
import com.vn.edufy.business.dto.news.AdminNewsFilterDTO;
import com.vn.edufy.business.dto.news.PublicNewsFilterDTO;
import com.vn.edufy.business.repository.NewsRepository;
import com.vn.edufy.infrastructure.jpa.NewsRepositorySql;
import com.vn.edufy.infrastructure.mapper.NewsSqlMapper;
import com.vn.edufy.infrastructure.specification.NewsSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class NewsRepositoryImpl implements NewsRepository {

    private final NewsRepositorySql newsRepositorySql;
    private final NewsSqlMapper newsSqlMapper;

    @Override
    public News save(News news) {
        var entity = newsSqlMapper.to(news);
        var saved = newsRepositorySql.save(entity);
        return newsSqlMapper.from(saved);
    }

    @Override
    public Optional<News> findById(String id) {
        return newsRepositorySql.findById(id)
                .filter(entity -> !Boolean.TRUE.equals(entity.getIsDeleted()))
                .map(newsSqlMapper::from);
    }

    @Override
    public Optional<News> findByIdIncludingDeleted(String id) {
        return newsRepositorySql.findById(id).map(newsSqlMapper::from);
    }

    @Override
    public Optional<News> findBySlug(String slug) {
        return newsRepositorySql.findBySlug(slug).map(newsSqlMapper::from);
    }

    @Override
    public void deleteById(String id) {
        newsRepositorySql.deleteById(id);
    }

    @Override
    public void hardDelete(String id) {
        newsRepositorySql.deleteById(id);
    }

    @Override
    public void restore(String id) {
        newsRepositorySql.findById(id).ifPresent(sql -> {
            sql.setIsDeleted(false);
            newsRepositorySql.save(sql);
        });
    }

    @Override
    public Page<News> searchForAdmin(AdminNewsFilterDTO filter, Pageable pageable) {
        var spec = NewsSpecification.buildAdminSpecification(filter);
        return newsRepositorySql.findAll(spec, pageable).map(newsSqlMapper::from);
    }

    @Override
    public Page<News> searchPublished(PublicNewsFilterDTO filter, Pageable pageable) {
        var spec = NewsSpecification.buildPublicSpecification(filter);
        return newsRepositorySql.findAll(spec, pageable).map(newsSqlMapper::from);
    }
}
