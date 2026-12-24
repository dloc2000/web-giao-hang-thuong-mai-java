package com.giaohang.modules.user.service;

import com.giaohang.common.exception.ResourceNotFoundException;
import com.giaohang.modules.user.dto.request.DeliveryAddressRequest;
import com.giaohang.modules.user.dto.response.DeliveryAddressResponse;
import com.giaohang.modules.user.entity.DeliveryAddress;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.DeliveryAddressRepository;
import com.giaohang.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DeliveryAddressService {
    private final DeliveryAddressRepository addressRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<DeliveryAddressResponse> list(String email) {
        User user = findUser(email);
        return addressRepository.findAllByUser_IdOrderByDefaultAddressDescCreatedAtDesc(user.getId())
                .stream().map(DeliveryAddressResponse::from).toList();
    }

    @Transactional
    public DeliveryAddressResponse create(String email, DeliveryAddressRequest request) {
        User user = findUser(email);
        DeliveryAddress address = new DeliveryAddress();
        address.setUser(user);
        apply(address, request);
        DeliveryAddress duplicate = findDuplicate(user.getId(), address, null);
        if (duplicate != null) {
            return DeliveryAddressResponse.from(duplicate);
        }
        address.setDefaultAddress(request.defaultAddress() || !addressRepository.existsByUser_Id(user.getId()));
        if (address.isDefaultAddress()) clearDefault(user.getId());
        return DeliveryAddressResponse.from(addressRepository.save(address));
    }

    @Transactional
    public DeliveryAddressResponse update(String email, UUID id, DeliveryAddressRequest request) {
        User user = findUser(email);
        DeliveryAddress address = findAddress(id, user.getId());
        boolean wasDefault = address.isDefaultAddress();
        DeliveryAddress addressToCheck = new DeliveryAddress();
        apply(addressToCheck, request);
        DeliveryAddress duplicate = findDuplicate(user.getId(), addressToCheck, id);
        if (duplicate != null) {
            return DeliveryAddressResponse.from(duplicate);
        }
        apply(address, request);
        if (request.defaultAddress() || address.isDefaultAddress()) clearDefault(user.getId());
        address.setDefaultAddress(request.defaultAddress());
        if (wasDefault && !request.defaultAddress()) {
            addressRepository.findAllByUser_IdOrderByDefaultAddressDescCreatedAtDesc(user.getId()).stream()
                    .filter(candidate -> !candidate.getId().equals(id)).findFirst()
                    .ifPresent(next -> next.setDefaultAddress(true));
        }
        return DeliveryAddressResponse.from(address);
    }

    @Transactional
    public DeliveryAddressResponse setDefault(String email, UUID id) {
        User user = findUser(email);
        DeliveryAddress address = findAddress(id, user.getId());
        clearDefault(user.getId());
        address.setDefaultAddress(true);
        return DeliveryAddressResponse.from(address);
    }

    @Transactional
    public void delete(String email, UUID id) {
        User user = findUser(email);
        DeliveryAddress address = findAddress(id, user.getId());
        boolean wasDefault = address.isDefaultAddress();
        addressRepository.delete(address);
        if (wasDefault) {
            addressRepository.findAllByUser_IdOrderByDefaultAddressDescCreatedAtDesc(user.getId()).stream()
                    .findFirst().ifPresent(next -> next.setDefaultAddress(true));
        }
    }

    private void apply(DeliveryAddress address, DeliveryAddressRequest request) {
        address.setLabel(request.label() == null || request.label().isBlank()
                ? "\u0110\u1ecba ch\u1ec9" : request.label().trim());
        address.setRecipientName(request.recipientName().trim());
        address.setRecipientPhone(request.recipientPhone().trim());
        address.setProvince(request.province().trim());
        address.setDistrict(null);
        address.setWard(request.ward().trim());
        address.setStreetAddress(request.streetAddress().trim());
    }

    private DeliveryAddress findDuplicate(UUID userId, DeliveryAddress address, UUID excludedId) {
        return addressRepository.findAllByUser_IdOrderByDefaultAddressDescCreatedAtDesc(userId).stream()
                .filter(existing -> excludedId == null || !existing.getId().equals(excludedId))
                .filter(existing -> existing.getLabel().equals(address.getLabel())
                        && existing.getRecipientName().equals(address.getRecipientName())
                        && existing.getRecipientPhone().equals(address.getRecipientPhone())
                        && existing.getProvince().equals(address.getProvince())
                        && existing.getWard().equals(address.getWard())
                        && existing.getStreetAddress().equals(address.getStreetAddress()))
                .findFirst()
                .orElse(null);
    }

    private void clearDefault(UUID userId) {
        addressRepository.findAllByUser_IdOrderByDefaultAddressDescCreatedAtDesc(userId)
                .forEach(address -> address.setDefaultAddress(false));
        addressRepository.flush();
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng: " + email));
    }

    private DeliveryAddress findAddress(UUID id, UUID userId) {
        return addressRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ giao hàng: " + id));
    }
}
