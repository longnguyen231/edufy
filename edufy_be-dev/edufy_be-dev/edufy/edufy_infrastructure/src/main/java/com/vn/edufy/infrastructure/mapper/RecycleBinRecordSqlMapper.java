package com.vn.edufy.infrastructure.mapper;

import com.vn.edufy.business.domain.RecycleBinRecord;
import com.vn.edufy.infrastructure.entity.RecycleBinRecordSql;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface RecycleBinRecordSqlMapper {

    @Mapping(target = "restoreState", expression = "java(mapState(sql.getRestoreState()))")
    RecycleBinRecord fromSql(RecycleBinRecordSql sql);

    @Mapping(target = "restoreState", expression = "java(mapState(domain.getRestoreState()))")
    RecycleBinRecordSql toSql(RecycleBinRecord domain);

    default RecycleBinRecord.RestoreState mapState(String value) {
        if (value == null) {
            return RecycleBinRecord.RestoreState.PENDING;
        }
        return RecycleBinRecord.RestoreState.valueOf(value);
    }

    default String mapState(RecycleBinRecord.RestoreState state) {
        return state == null ? RecycleBinRecord.RestoreState.PENDING.name() : state.name();
    }
}
