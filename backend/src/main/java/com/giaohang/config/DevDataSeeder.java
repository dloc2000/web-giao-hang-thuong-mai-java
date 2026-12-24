package com.giaohang.config;

import com.giaohang.modules.product.entity.Category;
import com.giaohang.modules.product.entity.InventoryMovement;
import com.giaohang.modules.product.entity.InventoryMovementType;
import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.entity.ProductImage;
import com.giaohang.modules.product.entity.ProductVariant;
import com.giaohang.modules.product.repository.CategoryRepository;
import com.giaohang.modules.product.repository.InventoryMovementRepository;
import com.giaohang.modules.product.repository.ProductRepository;
import com.giaohang.modules.user.entity.Role;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@Profile("dev")
@RequiredArgsConstructor
public class DevDataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final InventoryMovementRepository movementRepository;

    @Override
    @Transactional
    public void run(String... args) {
        User admin = seedAdminUser();
        seedShipperUser();
        seedCatalog(admin);
    }

    private User seedAdminUser() {
        return userRepository.findByEmail("admin@giaohang.vn").orElseGet(() -> {
            User created = userRepository.save(User.builder()
                    .fullName("Quản trị viên Hệ thống")
                    .email("admin@giaohang.vn")
                    .password(passwordEncoder.encode("Admin@123"))
                    .phone("0909000111")
                    .role(Role.ADMIN)
                    .active(true)
                    .build());
            log.info("Seeded default dev admin account: admin@giaohang.vn / Admin@123");
            return created;
        });
    }

    private User seedShipperUser() {
        return userRepository.findByEmail("shipper@giaohang.vn").orElseGet(() -> {
            User created = userRepository.save(User.builder()
                    .fullName("Nhân viên giao hàng mẫu")
                    .email("shipper@giaohang.vn")
                    .password(passwordEncoder.encode("Shipper@123"))
                    .phone("0909000222")
                    .role(Role.SHIPPER)
                    .active(true)
                    .build());
            log.info("Seeded default dev shipper account: shipper@giaohang.vn / Shipper@123");
            return created;
        });
    }

    private void seedCatalog(User admin) {
        if (categoryRepository.count() > 0) {
            return;
        }

        Category electronics = categoryRepository.save(Category.builder()
                .name("Thiết bị công nghệ")
                .slug("thiet-bi-cong-nghe")
                .description("Tai nghe, bàn phím cơ, phụ kiện làm việc hiện đại")
                .active(true)
                .build());

        Category fashion = categoryRepository.save(Category.builder()
                .name("Thời trang tối giản")
                .slug("thoi-trang-toi-gian")
                .description("Áo khoác, áo thun và phụ kiện phong cách tối giản")
                .active(true)
                .build());

        Category homeLiving = categoryRepository.save(Category.builder()
                .name("Đời sống & Nhà cửa")
                .slug("doi-song-nha-cua")
                .description("Đèn bàn, bình giữ nhiệt, đồ dùng gia đình tiện ích")
                .active(true)
                .build());

        Product headphones = Product.builder()
                .category(electronics)
                .name("Tai nghe chống ồn Studio ANC Pro")
                .slug("tai-nghe-chong-on-studio-anc-pro")
                .sku("SL-ANC-PRO")
                .brand("SonicLab")
                .shortDescription("Chống ồn chủ động 45dB, pin 48 giờ, sạc nhanh USB-C.")
                .description("Thiết kế công thái học siêu nhẹ 240g, hỗ trợ kết nối đa điểm Bluetooth 5.4.")
                .price(new BigDecimal("2490000"))
                .stockQuantity(39)
                .weightGrams(380)
                .imageUrl("https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80")
                .active(true)
                .build();

        headphones.getVariants().addAll(List.of(
                ProductVariant.builder()
                        .product(headphones)
                        .sku("SL-ANC-BLK")
                        .name("Đen Nhám")
                        .attributes(Map.of("Màu sắc", "Đen Nhám"))
                        .price(new BigDecimal("2490000"))
                        .compareAtPrice(new BigDecimal("2990000"))
                        .stockQuantity(32)
                        .weightGrams(380)
                        .build(),
                ProductVariant.builder()
                        .product(headphones)
                        .sku("SL-ANC-SLV")
                        .name("Bạc Titan")
                        .attributes(Map.of("Màu sắc", "Bạc Titan"))
                        .price(new BigDecimal("2590000"))
                        .compareAtPrice(new BigDecimal("2990000"))
                        .stockQuantity(7)
                        .weightGrams(380)
                        .build()
        ));
        headphones.getImages().add(ProductImage.builder()
                .product(headphones)
                .imageUrl("https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80")
                .altText("Tai nghe Studio ANC Pro")
                .primary(true)
                .sortOrder(0)
                .build());

        Product keyboard = Product.builder()
                .category(electronics)
                .name("Bàn phím cơ không dây KeyFlow 75%")
                .slug("ban-phim-co-khong-day-keyflow-75")
                .sku("KF75-PRO")
                .brand("KeyFlow")
                .shortDescription("Layout 75% gọn gàng, gasket mount, hot-swap 5 pin.")
                .description("Khung nhôm CNC nguyên khối, 3 chế độ kết nối (2.4GHz, Bluetooth, Wired).")
                .price(new BigDecimal("1890000"))
                .stockQuantity(18)
                .weightGrams(950)
                .imageUrl("https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80")
                .active(true)
                .build();

        keyboard.getVariants().add(ProductVariant.builder()
                .product(keyboard)
                .sku("KF75-WHT-BRN")
                .name("Trắng Sữa / Brown Switch")
                .attributes(Map.of("Màu sắc", "Trắng Sữa", "Switch", "Brown"))
                .price(new BigDecimal("1890000"))
                .compareAtPrice(new BigDecimal("2150000"))
                .stockQuantity(18)
                .weightGrams(950)
                .build());
        keyboard.getImages().add(ProductImage.builder()
                .product(keyboard)
                .imageUrl("https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80")
                .altText("Bàn phím cơ KeyFlow 75%")
                .primary(true)
                .sortOrder(0)
                .build());

        Product bottle = Product.builder()
                .category(homeLiving)
                .name("Bình giữ nhiệt thép không gỉ ThermoPure 650ml")
                .slug("binh-giu-nhiet-thermopure-650ml")
                .sku("TP-650-MAIN")
                .brand("ThermoPure")
                .shortDescription("Giữ lạnh 24h, giữ nóng 12h, sơn tĩnh điện chống trầy.")
                .description("Ruột inox 316 cao cấp an toàn thực phẩm, nắp vặn chống tràn 100%.")
                .price(new BigDecimal("390000"))
                .stockQuantity(64)
                .weightGrams(340)
                .imageUrl("https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80")
                .active(true)
                .build();

        bottle.getVariants().add(ProductVariant.builder()
                .product(bottle)
                .sku("TP-650-SAGE")
                .name("Xanh Bạc Hà - 650ml")
                .attributes(Map.of("Màu sắc", "Xanh Bạc Hà", "Dung tích", "650ml"))
                .price(new BigDecimal("390000"))
                .compareAtPrice(new BigDecimal("450000"))
                .stockQuantity(64)
                .weightGrams(340)
                .build());
        bottle.getImages().add(ProductImage.builder()
                .product(bottle)
                .imageUrl("https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80")
                .altText("Bình giữ nhiệt ThermoPure")
                .primary(true)
                .sortOrder(0)
                .build());

        List<Product> saved = productRepository.saveAll(List.of(headphones, keyboard, bottle));
        for (Product product : saved) {
            for (ProductVariant variant : product.getVariants()) {
                movementRepository.save(InventoryMovement.builder()
                        .product(product)
                        .variant(variant)
                        .movementType(InventoryMovementType.IMPORT)
                        .quantityDelta(variant.getStockQuantity())
                        .stockAfter(variant.getStockQuantity())
                        .referenceType("SEED")
                        .referenceId(product.getId())
                        .note("Khởi tạo dữ liệu mẫu môi trường dev")
                        .createdBy(admin.getId())
                        .build());
            }
        }
        log.info("Seeded {} categories and {} sample products", 3, saved.size());
    }
}
