package com.vn.edufy.business.dto.session;

import lombok.Getter;
import lombok.Setter;

import java.util.Set;

@Getter
@Setter
public class BookSessionDTO {
    private Set<String> sessionIds;
}
