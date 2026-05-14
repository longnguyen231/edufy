package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.Admin;
import com.vn.edufy.business.domain.News;
import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.business.dto.news.*;
import com.vn.edufy.business.dto.news.AdminNewsDetailViewDTO;
import com.vn.edufy.business.dto.recyclebin.DeletionMetadataDTO;
import com.vn.edufy.common.enums.news.NewsStatus;
import org.springframework.data.domain.Page;

public interface NewsService {

    Page<News> searchAdmin(AdminNewsSearchDTO searchDTO);
    Page<AdminNewsSummaryViewDTO> searchAdminViews(AdminNewsSearchDTO searchDTO);

    Page<News> searchPublished(PublicNewsSearchDTO searchDTO);

    News getAdminDetail(String id);
    AdminNewsDetailViewDTO getAdminDetailView(String id);

    News getPublishedBySlug(String slug);

    News createNews(NewsCreateCommandDTO command, Admin author);

    News updateNews(String id, NewsUpdateCommandDTO command, Admin author);

    void changeStatus(String id, NewsStatus newStatus);

    void toggleFeatured(String id, boolean isFeatured);

    RecycleBinRecord deleteNews(String id, DeletionMetadataDTO metadata);

    News restoreNews(String id);

    byte[] exportNews(AdminNewsSearchDTO searchDTO);
}
