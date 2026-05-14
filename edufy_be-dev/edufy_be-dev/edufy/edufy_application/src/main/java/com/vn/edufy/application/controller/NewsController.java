package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.news.PublicNewsFilterRequestDTO;
import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.application.dto.response.news.PublicNewsDetailResponseDTO;
import com.vn.edufy.application.dto.response.news.PublicNewsSummaryResponseDTO;
import com.vn.edufy.application.mapper.news.NewsReqResMapper;
import com.vn.edufy.business.domain.News;
import com.vn.edufy.business.service.NewsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/news")
@RequiredArgsConstructor
public class NewsController {

    private final NewsService newsService;
    private final NewsReqResMapper newsReqResMapper;

    @GetMapping
    public BaseResponse<PageResponse<PublicNewsSummaryResponseDTO>> listPublished(
            @ModelAttribute @Valid PublicNewsFilterRequestDTO request
    ) {
        Page<News> pageResult = newsService.searchPublished(newsReqResMapper.toPublicSearchDTO(request));
        List<PublicNewsSummaryResponseDTO> content = pageResult.getContent()
                .stream()
                .map(newsReqResMapper::toPublicSummary)
                .toList();
        return BaseResponse.success(new PageResponse<>(
                content,
                pageResult.getTotalElements(),
                pageResult.getTotalPages(),
                pageResult.getNumber(),
                pageResult.getSize()
        ));
    }

    @GetMapping("/{slug}")
    public BaseResponse<PublicNewsDetailResponseDTO> getBySlug(@PathVariable String slug) {
        var news = newsService.getPublishedBySlug(slug);
        return BaseResponse.success(newsReqResMapper.toPublicDetail(news));
    }
}
