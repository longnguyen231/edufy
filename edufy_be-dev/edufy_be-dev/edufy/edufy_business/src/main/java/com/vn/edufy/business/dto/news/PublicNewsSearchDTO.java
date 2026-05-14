package com.vn.edufy.business.dto.news;

import com.vn.common_core.model.BasePaginatedData;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class PublicNewsSearchDTO extends BasePaginatedData<PublicNewsFilterDTO> {
}
