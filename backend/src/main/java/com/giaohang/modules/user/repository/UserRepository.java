package com.giaohang.modules.user.repository;

import com.giaohang.modules.user.entity.Role;
import com.giaohang.modules.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findAllByRoleAndActiveTrue(Role role);

    long countByActive(boolean active);

    @Query("select u from User u where " +
            "(:keyword = '' or lower(u.fullName) like lower(concat('%', :keyword, '%')) " +
            "or lower(u.email) like lower(concat('%', :keyword, '%')) " +
            "or lower(coalesce(u.phone, '')) like lower(concat('%', :keyword, '%'))) " +
            "and (:role is null or u.role = :role) " +
            "and (:active is null or u.active = :active)")
    Page<User> searchUsers(@Param("keyword") String keyword,
                           @Param("role") Role role,
                           @Param("active") Boolean active,
                           Pageable pageable);
}
