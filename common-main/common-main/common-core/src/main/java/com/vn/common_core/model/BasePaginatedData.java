package com.vn.common_core.model;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public abstract class BasePaginatedData<T> {
    private T filter;
    @Min(value = 0, message = "Page must be greater than or equal to 0")
    private int page = 0;
    @Min(value = 1, message = "Size must be greater than 0")
    @Max(value = 100, message = "Size cannot exceed 100")
    private int size = 10;
    @Size(max = 20, message = "sortBy must not exceed 20 characters")
    @Pattern(regexp = "^[a-zA-Z]+$", message = "sortBy can only contain letters a-z")
    private String sortBy = "createdDate";
    @Size(max = 10, message = "sortDir must not exceed 10 characters")
    @Pattern(regexp = "^[a-zA-Z]+$", message = "sortDir can only contain letters a-z")
    private String sortDir = "desc";

    public Pageable toPageable() {
        String actualSortBy = (sortBy != null && !sortBy.trim().isEmpty())
                ? sortBy : "createdDate";
        Sort.Direction direction = "desc".equalsIgnoreCase(sortDir)
                ? Sort.Direction.DESC : Sort.Direction.ASC;
        return PageRequest.of(page, size, Sort.by(direction, actualSortBy));
    }
}
