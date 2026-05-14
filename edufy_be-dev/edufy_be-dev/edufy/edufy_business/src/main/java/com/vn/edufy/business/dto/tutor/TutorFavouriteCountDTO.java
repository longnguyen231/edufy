package com.vn.edufy.business.dto.tutor;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class TutorFavouriteCountDTO {
    private final String tutorId;
    private final long favouriteCount;
}
