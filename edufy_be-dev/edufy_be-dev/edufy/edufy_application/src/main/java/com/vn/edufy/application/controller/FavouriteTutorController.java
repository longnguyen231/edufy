package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.favouritetutor.FavouriteTutorSaveRequestDTO;
import com.vn.edufy.application.mapper.FavouriteTutorMapper;
import com.vn.edufy.business.service.FavouriteTutorService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/favourite/tutors")
@RequiredArgsConstructor
public class FavouriteTutorController {
    private final FavouriteTutorService favouriteTutorService;
    private final FavouriteTutorMapper favouriteTutorMapper;

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<Void> save(@RequestBody FavouriteTutorSaveRequestDTO favouriteTutorSaveRequestDTO,
                                   @RequestHeader(value = "x-session-id", required = false) String sessionHeaderId) {
        favouriteTutorService.save(favouriteTutorMapper.from(favouriteTutorSaveRequestDTO), sessionHeaderId);
        return BaseResponse.success("Lưu gia sư yêu thích thành công");
    }

    @DeleteMapping("{id}")
    @PreAuthorize("hasRole('STUDENT')")
    public BaseResponse<Void> delete(@PathVariable String id) {
        favouriteTutorService.deleteFavouriteTutorById(id);
        return BaseResponse.success("Xóa gia sư yêu thích thành công");
    }
}
