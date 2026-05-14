package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.TutorApplication;
import com.vn.edufy.infrastructure.entity.TutorApplicationSql;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Named;

import java.util.List;
import java.util.Arrays;

@Mapper(componentModel = "spring")
public interface TutorApplicationSqlMapper {
    @Mapping(target = "subjectIds", source = "subjectIds", qualifiedByName = "joinSubjectIds")
    TutorApplicationSql to(TutorApplication tutorApplication);

    @Mapping(target = "subjectIds", source = "subjectIds", qualifiedByName = "splitSubjectIds")
    TutorApplication from(TutorApplicationSql tutorApplicationSql);

    @Named("joinSubjectIds")
    static String joinSubjectIds(List<String> subjectIds) {
        return join(subjectIds);
    }

    @Named("splitSubjectIds")
    static List<String> splitSubjectIds(String subjectIds) {
        return split(subjectIds);
    }

    private static String join(List<String> ids) {
        if (ids == null || ids.isEmpty()) {
            return null;
        }
        return String.join("|", ids);
    }

    private static List<String> split(String ids) {
        if (ids == null || ids.isBlank()) {
            return List.of();
        }
        return Arrays.stream(ids.split("\\|"))
                .filter(g -> !g.isBlank())
                .toList();
    }
}
