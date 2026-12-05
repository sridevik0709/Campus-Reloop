package com.campusmart.service;

import com.campusmart.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Shared local-disk storage handler for academic documents and lab manuals.
 * Validates file extensions, prevents path traversal, and stores files outside the database.
 */
@Service
public class FileStorageService {

    public static final Set<String> ACADEMIC_ALLOWED_EXTENSIONS = Set.of(
            "pdf", "doc", "docx", "ppt", "pptx", "png", "jpg", "jpeg", "webp", "gif", "zip"
    );

    public static final Set<String> LAB_ALLOWED_EXTENSIONS = Set.of(
            "pdf", "doc", "docx", "ppt", "pptx", "png", "jpg", "jpeg", "webp", "gif", "zip", "txt"
    );

    private static final Map<String, String> EXTENSION_MIME_TYPES = Map.ofEntries(
            Map.entry("pdf", "application/pdf"),
            Map.entry("doc", "application/msword"),
            Map.entry("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
            Map.entry("ppt", "application/vnd.ms-powerpoint"),
            Map.entry("pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"),
            Map.entry("png", "image/png"),
            Map.entry("jpg", "image/jpeg"),
            Map.entry("jpeg", "image/jpeg"),
            Map.entry("webp", "image/webp"),
            Map.entry("gif", "image/gif"),
            Map.entry("zip", "application/zip"),
            Map.entry("txt", "text/plain")
    );

    private final Path rootLocation;

    public FileStorageService(@Value("${campusreloop.storage.dir:./uploads}") String storageDir) {
        this.rootLocation = Paths.get(storageDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize upload storage directory: " + this.rootLocation, ex);
        }
    }

    public StoredFileResult storeFile(MultipartFile file, String subFolder, Set<String> allowedExtensions) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please attach a valid non-empty document file.");
        }

        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
        String cleanBaseName = Paths.get(rawName).getFileName().toString()
                .replaceAll("[^a-zA-Z0-9._-]", "_");

        String extension = extractExtension(cleanBaseName);
        if (extension.isEmpty() || !allowedExtensions.contains(extension)) {
            throw new IllegalArgumentException(
                    "Unsupported file type '." + extension + "'. Allowed types: PDF, DOC, DOCX, PPT, PPTX, PNG/JPG/WEBP/GIF, ZIP."
            );
        }

        String cleanFolder = subFolder.replaceAll("[^a-zA-Z0-9_-]", "");
        Path folderPath = rootLocation.resolve(cleanFolder).normalize();
        if (!folderPath.startsWith(rootLocation)) {
            throw new IllegalArgumentException("Invalid storage folder path.");
        }

        try {
            Files.createDirectories(folderPath);
            String storedFileName = UUID.randomUUID() + "_" + cleanBaseName;
            Path destination = folderPath.resolve(storedFileName).normalize();
            if (!destination.startsWith(folderPath)) {
                throw new IllegalArgumentException("Cannot store file outside the designated upload folder.");
            }
            Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);

            String relativePath = cleanFolder + "/" + storedFileName;
            String mimeType = resolveMimeType(extension, file.getContentType());
            return new StoredFileResult(
                    cleanBaseName,
                    relativePath,
                    extension,
                    mimeType,
                    file.getSize()
            );
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store uploaded file safely on disk.", ex);
        }
    }

    public Resource loadAsResource(String relativeStoredPath) {
        if (relativeStoredPath == null || relativeStoredPath.isBlank()) {
            throw new ResourceNotFoundException("Stored file path is missing.");
        }
        Path filePath = rootLocation.resolve(relativeStoredPath).normalize();
        if (!filePath.startsWith(rootLocation) || !Files.exists(filePath) || !Files.isReadable(filePath)) {
            throw new ResourceNotFoundException("Uploaded document file was not found on storage disk.");
        }
        try {
            return new UrlResource(filePath.toUri());
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Failed to open stored document file.");
        }
    }

    public void deleteIfExists(String relativeStoredPath) {
        if (relativeStoredPath == null || relativeStoredPath.isBlank()) {
            return;
        }
        try {
            Path filePath = rootLocation.resolve(relativeStoredPath).normalize();
            if (filePath.startsWith(rootLocation)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException ignored) {
            // Best-effort cleanup after DB transaction removal
        }
    }

    private String extractExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        if (idx < 0 || idx == filename.length() - 1) {
            return "";
        }
        return filename.substring(idx + 1).toLowerCase(Locale.ROOT);
    }

    private String resolveMimeType(String extension, String clientContentType) {
        String mapped = EXTENSION_MIME_TYPES.get(extension);
        if (mapped != null) {
            return mapped;
        }
        return (clientContentType != null && !clientContentType.isBlank())
                ? clientContentType
                : "application/octet-stream";
    }

    public record StoredFileResult(
            String originalFileName,
            String storedFilePath,
            String fileExtension,
            String contentType,
            long fileSizeBytes
    ) {}
}
