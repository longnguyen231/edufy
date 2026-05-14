package com.vn.edufy.business.repository;



import java.io.IOException;

public interface DatasetProvider {
    enum DatasetType {
        ITEMS, USERS, INTERACTIONS
    }

    void exportDatasetToS3(DatasetType type, String bucket, boolean skipIfAlreadyExists)
            throws IOException;
}
