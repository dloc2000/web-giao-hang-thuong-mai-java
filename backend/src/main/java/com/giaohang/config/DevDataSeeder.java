package com.giaohang.config;

import com.giaohang.modules.product.entity.Category;
import com.giaohang.modules.product.entity.InventoryMovement;
import com.giaohang.modules.product.entity.InventoryMovementType;
import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.entity.ProductImage;
import com.giaohang.modules.product.entity.ProductStatus;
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

    private void seedCatalog(User admin) {
        if (categoryRepository.count() > 0) {
            return;
        }

        Category electronics = categoryRepository.save(Category.builder()
                .name("Thiết bị công nghệ")
                .slug("thiet-bi-cong-nghe")
                .description("Tai nghe, bàn phím cơ, phụ kiện làm việc hiện đại")
                .sortOrder(1)
                .active(true)
                .build());

        Category fashion = categoryRepository.save(Category.builder()
                .name("Thời trang tối giản")
                .slug("thoi-trang-toi-gian")
                .description("Áo khoác, áo thun và phụ kiện phong cách tối giản")
                .sortOrder(2)
                .active(true)
                .build());

        Category homeLiving = categoryRepository.save(Category.builder()
                .name("Đời sống & Nhà cửa")
                .slug("doi-song-nha-cua")
                .description("Đèn bàn, bình giữ nhiệt, đồ dùng gia đình tiện ích")
                .sortOrder(3)
                .active(true)
                .build());

        Product headphones = Product.builder()
                .category(electronics)
                .name("Tai nghe chống ồn Studio ANC Pro")
                .slug("tai-nghe-chong-on-studio-anc-pro")
                .shortDescription("Chống ồn chủ động 45dB, pin 48 giờ, sạc nhanh USB-C.")
                .description("Thiết kế công thái học siêu nhẹ 240g, hỗ trợ kết nối đa điểm Bluetooth 5.4 và âm thanh Hi-Res.")
                .brand("SonicLab")
                .status(ProductStatus.ACTIVE)
                .soldCount(128)
                .build();

        ProductVariant hpBlack = ProductVariant.builder()
                .product(headphones)
                .sku("SL-ANC-BLK")
                .name("Đen Nhám")
                .attributes(Map.of("Màu sắc", "Đen Nhám"))
                .price(new BigDecimal("2490000"))
                .compareAtPrice(new BigDecimal("2990000"))
                .stockQuantity(32)
                .weightGrams(380)
                .build();

        ProductVariant hpSilver = ProductVariant.builder()
                .product(headphones)
                .sku("SL-ANC-SLV")
                .name("Bạc Titan")
                .attributes(Map.of("Màu sắc", "Bạc Titan"))
                .price(new BigDecimal("2590000"))
                .compareAtPrice(new BigDecimal("2990000"))
                .stockQuantity(7)
                .weightGrams(380)
                .build();

        headphones.getVariants().addAll(List.of(hpBlack, hpSilver));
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
                .shortDescription("Layout 75% gọn gàng, gasket mount, hot-swap 5 pin.")
                .description("Khung nhôm CNC nguyên khối, 3 chế độ kết nối (2.4GHz, Bluetooth, Wired), keycap PBT double-shot.")
                .brand("KeyFlow")
                .status(ProductStatus.ACTIVE)
                .soldCount(84)
                .build();

        ProductVariant kbWhite = ProductVariant.builder()
                .product(keyboard)
                .sku("KF75-WHT-BRN")
                .name("Trắng Sữa / Brown Switch")
                .attributes(Map.of("Màu sắc", "Trắng Sữa", "Switch", "Brown"))
                .price(new BigDecimal("1890000"))
                .compareAtPrice(new BigDecimal("2150000"))
                .stockQuantity(18)
                .weightGrams(950)
                .build();

        keyboard.getVariants().add(kbWhite);
        keyboard.getImages().add(ProductImage.builder()
                .product(keyboard)
                .imageUrl("https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80")
                .altText("Bàn phím cơ KeyFlow 75%")
                .primary(true)
                .sortOrder(0)
                .build());

        Product jacket = Product.builder()
                .category(fashion)
                .name("Áo khoác gió chống nước Urban Shell")
                .slug("ao-khoac-gio-chong-nuoc-urban-shell")
                .shortDescription("Chất vải 3 lớp thoáng khí, trượt nước nhẹ, gấp gọn tiện mang.")
                .description("Phù hợp di chuyển hàng ngày và du lịch, khóa kéo YKK chống thấm, đường may ép seam.")
                .brand("NordicWear")
                .status(ProductStatus.DRAFT)
                .soldCount(0)
                .build();

        ProductVariant jkM = ProductVariant.builder()
                .product(jacket)
                .sku("NW-SHL-OLI-M")
                .name("Xanh Rêu - Size M")
                .attributes(Map.of("Màu sắc", "Xanh Rêu", "Kích cỡ", "M"))
                .price(new BigDecimal("890000"))
                .compareAtPrice(new BigDecimal("1090000"))
                .stockQuantity(15)
                .weightGrams(420)
                .build();

        ProductVariant jkL = ProductVariant.builder()
                .product(jacket)
                .sku("NW-SHL-OLI-L")
                .name("Xanh Rêu - Size L")
                .attributes(Map.of("Màu sắc", "Xanh Rêu", "Kích cỡ", "L"))
                .price(new BigDecimal("890000"))
                .compareAtPrice(new BigDecimal("1090000"))
                .stockQuantity(5)
                .weightGrams(450)
                .build();

        jacket.getVariants().addAll(List.of(jkM, jkL));
        jacket.getImages().add(ProductImage.builder()
                .product(jacket)
                .imageUrl("https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80")
                .altText("Áo khoác Urban Shell")
                .primary(true)
                .sortOrder(0)
                .build());

        Product bottle = Product.builder()
                .category(homeLiving)
                .name("Bình giữ nhiệt thép không gỉ ThermoPure 650ml")
                .slug("binh-giu-nhiet-thermopure-650ml")
                .shortDescription("Giữ lạnh 24h, giữ nóng 12h, sơn tĩnh điện chống trầy.")
                .description("Ruột inox 316 cao cấp an toàn thực phẩm, nắp vặn chống tràn 100%, phù hợp mọi khay giữ ly.")
                .brand("ThermoPure")
                .status(ProductStatus.ACTIVE)
                .soldCount(215)
                .build();

        ProductVariant btMatte = ProductVariant.builder()
                .product(bottle)
                .sku("TP-650-SAGE")
                .name("Xanh Bạc Hà - 650ml")
                .attributes(Map.of("Màu sắc", "Xanh Bạc Hà", "Dung tích", "650ml"))
                .price(new BigDecimal("390000"))
                .compareAtPrice(new BigDecimal("450000"))
                .stockQuantity(64)
                .weightGrams(340)
                .build();

        bottle.getVariants().add(btMatte);
        bottle.getImages().add(ProductImage.builder()
                .product(bottle)
                .imageUrl("https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80")
                .altText("Bình giữ nhiệt ThermoPure")
                .primary(true)
                .sortOrder(0)
                .build());

        List<Product> savedProducts = productRepository.saveAll(List.of(headphones, keyboard, jacket, bottle));
        for (Product product : savedProducts) {
            for (ProductVariant variant : product.getVariants()) {
                movementRepository.save(InventoryMovement.builder()
                        .variant(variant)
                        .movementType(InventoryMovementType.IMPORT)
                        .quantityDelta(variant.getStockQuantity())
                        .stockAfter(variant.getStockQuantity())
                        .referenceType("SEED")
                        .referenceId(product.getId())
                        .note("Dữ liệu khởi tạo môi trường dev")
                        .createdBy(admin.getId())
                        .build());
            }
        }
        log.info("Seeded {} categories and {} sample products", 3, savedProducts.size());
    }
}
