package com.giaohang.modules.user.service;

import com.giaohang.common.exception.ResourceNotFoundException;
import com.giaohang.modules.user.dto.response.UserResponse;
import com.giaohang.modules.user.dto.response.UserSummaryResponse;
import com.giaohang.modules.user.dto.request.UpdateProfileRequest;
import com.giaohang.modules.user.dto.request.AdminUpdateUserRequest;
import com.giaohang.modules.user.dto.request.AdminCreateUserRequest;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.entity.Role;
import com.giaohang.modules.user.repository.UserRepository;
import com.giaohang.common.dto.PageResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public UserResponse createUser(AdminCreateUserRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new com.giaohang.common.exception.AppException(
                    com.giaohang.common.exception.ErrorCode.EMAIL_ALREADY_EXISTS, "Email đã được sử dụng");
        }
        User user = User.builder()
                .fullName(request.fullName().trim())
                .email(email)
                .password(passwordEncoder.encode(request.password()))
                .role(request.role())
                .active(true)
                .build();
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getByEmail(String email) {
        User user = userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng: " + email));
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateProfile(String email, UpdateProfileRequest request) {
        User user = userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng: " + email));
        user.setFullName(request.fullName().trim());
        user.setPhone(request.phone() == null || request.phone().isBlank() ? null : request.phone().trim());
        return UserResponse.from(user);
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> getUsers(String keyword, Role role, Boolean active, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
        String normalizedKeyword = keyword == null ? "" : keyword.trim();

        var result = userRepository.searchUsers(normalizedKeyword, role, active, pageable);
        return PageResponse.from(result.map(UserResponse::from));
    }

    @Transactional(readOnly = true)
    public UserSummaryResponse getSummary() {
        long total = userRepository.count();
        long active = userRepository.countByActive(true);
        return new UserSummaryResponse(total, active, total - active);
    }

    @Transactional
    public UserResponse updateUser(java.util.UUID id, AdminUpdateUserRequest request) {
        User user = findUser(id);
        user.setFullName(request.fullName().trim());
        user.setPhone(request.phone() == null || request.phone().isBlank() ? null : request.phone().trim());
        user.setRole(request.role());
        if (request.password() != null && !request.password().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.password()));
        }
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateStatus(java.util.UUID id, boolean active, String currentAdminEmail) {
        User user = findUser(id);
        if (!active && user.getEmail().equalsIgnoreCase(currentAdminEmail)) {
            throw new com.giaohang.common.exception.AppException(
                    com.giaohang.common.exception.ErrorCode.FORBIDDEN,
                    "Bạn không thể khóa tài khoản đang đăng nhập");
        }
        user.setActive(active);
        return UserResponse.from(user);
    }

    private User findUser(java.util.UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng: " + id));
    }
}
