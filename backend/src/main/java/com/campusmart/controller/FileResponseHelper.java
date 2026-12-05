package com.campusmart.controller;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import java.nio.charset.StandardCharsets;

final class FileResponseHelper {

    private FileResponseHelper() {}

    static ResponseEntity<Resource> buildFileResponse(
            Resource resource,
            String originalFileName,
            String contentType,
            boolean asAttachment
    ) {
        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(contentType);
        } catch (Exception ex) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }
        ContentDisposition disposition = (asAttachment ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename(originalFileName, StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(resource);
    }

    static ResponseEntity<Resource> buildTextAttachment(String textContent, String fileName) {
        ByteArrayResource bytes = new ByteArrayResource(textContent.getBytes(StandardCharsets.UTF_8));
        return buildFileResponse(bytes, fileName, "text/plain; charset=utf-8", true);
    }
}
