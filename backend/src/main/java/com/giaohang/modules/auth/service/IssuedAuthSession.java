package com.giaohang.modules.auth.service;

import com.giaohang.modules.user.dto.response.UserResponse;

public record IssuedAuthSession(String sessionId, String csrfToken, UserResponse user) {}
