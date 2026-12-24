package com.giaohang.modules.product.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/uploads")
public class FileUploadController {

    private static final long MAX_FILE_SIZE_BYTES = 10L * 1024 * 1024; // 10MB
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "gif");

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Map<String, String>> uploadImage(
            @RequestParam("file") MultipartFile file,
            HttpServletRequest request
    ) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Vui lòng chọn tệp hình ảnh để tải lên");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Kích thước ảnh tối đa là 10MB");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "";
        String ext = extractExtension(originalName);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Chỉ hỗ trợ ảnh định dạng JPG, PNG, WEBP, GIF");
        }

        String storedName = UUID.randomUUID() + "." + ext;
        Path targetDir = Path.of("uploads", "images").toAbsolutePath().normalize();
        try {
            Files.createDirectories(targetDir);
            Path targetFile = targetDir.resolve(storedName);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, targetFile, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new AppException(ErrorCode.INTERNAL_ERROR, "Không thể lưu tệp hình ảnh lên máy chủ");
        }

        String publicUrl = ServletUriComponentsBuilder.fromRequestUri(request)
                .replacePath("/uploads/images/" + storedName)
                .replaceQuery(null)
                .toUriString();

        return ApiResponse.ok("Tải ảnh lên thành công", Map.of(
                "url", publicUrl,
                "fileName", storedName
        ));
    }

    private String extractExtension(String filename) {
        int dotIdx = filename.lastIndexOf('.');
        if (dotIdx < 0 || dotIdx == filename.length() - 1) {
            return "";
        }
        return filename.substring(dotIdx + 1).toLowerCase();
    }
}
