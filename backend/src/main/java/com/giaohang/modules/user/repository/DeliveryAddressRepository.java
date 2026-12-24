package com.giaohang.modules.user.repository;

import com.giaohang.modules.user.entity.DeliveryAddress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DeliveryAddressRepository extends JpaRepository<DeliveryAddress, UUID> {
    List<DeliveryAddress> findAllByUser_IdOrderByDefaultAddressDescCreatedAtDesc(UUID userId);
    Optional<DeliveryAddress> findByIdAndUser_Id(UUID id, UUID userId);
    boolean existsByUser_Id(UUID userId);
    void deleteAllByUser_Id(UUID userId);
}
