package com.agribazaar.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

/**
 * Handles secure local file uploads with strict extension, MIME, and size checks.
 * Sanitizes file names to prevent directory traversal attacks.
 */
@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_DOC_MIME = Set.of("application/pdf", "image/jpeg", "image/jpg", "image/png");
    private static final Set<String> ALLOWED_DOC_EXT = Set.of(".pdf", ".jpg", ".jpeg", ".png");
    private static final Set<String> ALLOWED_IMG_EXT = Set.of(".jpg", ".jpeg", ".png", ".webp");
    private static final Set<String> ALLOWED_VIDEO_EXT = Set.of(".mp4", ".webm", ".mov");

    private static final long MAX_DOC_BYTES = 5L * 1024 * 1024;    // 5 MB
    private static final long MAX_IMG_BYTES = 5L * 1024 * 1024;    // 5 MB
    private static final long MAX_VIDEO_BYTES = 20L * 1024 * 1024; // 20 MB

    private final Path rootUploadDir;

    public FileStorageService(@Value("${app.upload.dir:uploads}") String uploadDir) {
        this.rootUploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(rootUploadDir.resolve("documents"));
            Files.createDirectories(rootUploadDir.resolve("crops"));
            Files.createDirectories(rootUploadDir.resolve("profiles"));
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize upload directories", e);
        }
    }

    public StoredFile storeDocument(MultipartFile file) {
        return store(file, "documents", ALLOWED_DOC_EXT, ALLOWED_DOC_MIME, MAX_DOC_BYTES, "PDF, JPG, JPEG, or PNG up to 5 MB");
    }

    public StoredFile storeCropImage(MultipartFile file) {
        return store(file, "crops", ALLOWED_IMG_EXT, null, MAX_IMG_BYTES, "JPG, PNG, or WEBP up to 5MB");
    }

    public StoredFile storeCropVideo(MultipartFile file) {
        return store(file, "crops", ALLOWED_VIDEO_EXT, null, MAX_VIDEO_BYTES, "MP4, WEBM, or MOV up to 20MB");
    }

    public StoredFile storeProfilePhoto(MultipartFile file) {
        return store(file, "profiles", ALLOWED_IMG_EXT, null, MAX_IMG_BYTES, "JPG, PNG, or WEBP up to 5MB");
    }

    private StoredFile store(
            MultipartFile file,
            String subFolder,
            Set<String> allowedExt,
            Set<String> allowedMime,
            long maxBytes,
            String ruleHint
    ) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded file cannot be empty.");
        }
        if (file.getSize() > maxBytes) {
            throw new BadRequestException("File is too large. Allowed: " + ruleHint);
        }

        String originalName = file.getOriginalFilename() == null ? "file" : Paths.get(file.getOriginalFilename()).getFileName().toString();
        int dotIdx = originalName.lastIndexOf('.');
        String ext = dotIdx >= 0 ? originalName.substring(dotIdx).toLowerCase() : "";

        if (!allowedExt.contains(ext)) {
            throw new BadRequestException("Unsupported file format '" + ext + "'. Allowed: " + ruleHint);
        }

        String contentType = file.getContentType() != null ? file.getContentType().trim().toLowerCase() : "";
        if (allowedMime != null && !contentType.isEmpty()
                && !"application/octet-stream".equals(contentType)
                && !allowedMime.contains(contentType)) {
            throw new BadRequestException("Unsupported file content type '" + contentType + "'. Allowed: " + ruleHint);
        }

        String safeFileName = UUID.randomUUID().toString().replace("-", "").substring(0, 12) + ext;
        Path targetPath = rootUploadDir.resolve(subFolder).resolve(safeFileName).normalize();

        if (!targetPath.startsWith(rootUploadDir)) {
            throw new BadRequestException("Invalid file path.");
        }

        try {
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store uploaded file.", e);
        }

        String publicUrl = "/uploads/" + subFolder + "/" + safeFileName;
        String mimeType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        return new StoredFile(originalName, safeFileName, publicUrl, file.getSize(), mimeType);
    }

    public record StoredFile(
            String originalName,
            String storedName,
            String publicUrl,
            long sizeBytes,
            String mimeType
    ) {}
}
