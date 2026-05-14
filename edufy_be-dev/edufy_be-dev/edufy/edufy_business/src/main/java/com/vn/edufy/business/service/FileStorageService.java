package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.storage.PresignedUpload;

public interface FileStorageService {
    PresignedUpload createPresignedUpload(String fileName, String contentType, Long contentLength, String directory);
}
