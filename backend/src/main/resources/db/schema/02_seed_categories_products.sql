-- ============================================================================
-- Seed Data: 5 Categories & 30 Products (PostgreSQL 17)
-- Idempotent: có thể chạy lại nhiều lần không bị lỗi trùng slug/sku
-- ============================================================================

SET client_encoding = 'UTF8';
BEGIN;

-- 1. INSERT 5 LOẠI SẢN PHẨM (CATEGORIES)
INSERT INTO public.categories (id, name, slug, description, active, created_at, updated_at)
VALUES
    (gen_random_uuid(), 'Điện thoại & Phụ kiện', 'dien-thoai-phu-kien', 'Củ sạc nhanh, cáp sạc, pin dự phòng, ốp lưng và phụ kiện di động chính hãng', true, now(), now()),
    (gen_random_uuid(), 'Laptop & Thiết bị làm việc', 'laptop-thiet-bi-lam-viec', 'Bàn phím cơ, chuột công thái học, hub USB-C, giá đỡ laptop cho dân văn phòng', true, now(), now()),
    (gen_random_uuid(), 'Âm thanh & Tai nghe', 'am-thanh-tai-nghe', 'Tai nghe chống ồn ANC, loa Bluetooth di động, micro thu âm chất lượng cao', true, now(), now()),
    (gen_random_uuid(), 'Thời trang & Balo', 'thoi-trang-balo', 'Balo chống nước, áo khoác tối giản, túi đeo chéo và phụ kiện du lịch', true, now(), now()),
    (gen_random_uuid(), 'Gia dụng & Đời sống', 'gia-dung-doi-song', 'Bình giữ nhiệt, đèn bàn chống cận, máy lọc không khí mini và đồ dùng tiện ích', true, now(), now())
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    updated_at = now();

-- 2. INSERT 30 SẢN PHẨM (6 SẢN PHẨM / DANH MỤC)
INSERT INTO public.products (
    id, category_id, name, slug, sku, brand, short_description, description,
    price, stock_quantity, weight_grams, image_url, active, version, created_at, updated_at
)
SELECT
    gen_random_uuid(),
    c.id,
    v.name,
    v.slug,
    v.sku,
    v.brand,
    v.short_description,
    v.description,
    v.price,
    v.stock_quantity,
    v.weight_grams,
    v.image_url,
    true,
    0,
    now(),
    now()
FROM (
    VALUES
    -- ===== 1. Điện thoại & Phụ kiện (6 sản phẩm) =====
    ('dien-thoai-phu-kien', 'Củ sạc nhanh GaN 65W 3 cổng USB-C', 'cu-sac-nhanh-gan-65w-3-cong', 'PK-GAN-65W', 'VoltPro',
     'Công nghệ GaN siêu nhỏ gọn, sạc nhanh đồng thời Laptop và điện thoại.',
     'Hỗ trợ chuẩn PD 3.0 & PPS công suất tối đa 65W, 2 cổng USB-C và 1 cổng USB-A, bảo vệ quá nhiệt đa tầng.',
     490000.00, 45, 180, 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Pin sạc dự phòng MagSafe 10.000mAh Qi2', 'pin-du-phong-magsafe-10000mah-qi2', 'PK-MAG-10K', 'AnkerLab',
     'Sạc không dây từ tính 15W chuẩn Qi2, có chân đế gập tiện lợi.',
     'Dung lượng 10.000mAh, sạc nhanh có dây USB-C 30W, bề mặt phủ silicon mềm chống trầy mặt lưng điện thoại.',
     890000.00, 28, 260, 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Cáp sạc bọc dù USB-C to USB-C 100W 2m', 'cap-sac-boc-du-usbc-100w-2m', 'PK-CAB-100W', 'VoltPro',
     'Dây dù nylon siêu bền chịu gập 20.000 lần, tích hợp chip E-Marker.',
     'Truyền tải công suất tối đa 100W cho MacBook, iPad, điện thoại Android và iPhone 15/16 series.',
     159000.00, 120, 90, 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Ốp lưng chống sốc trong suốt MagSafe Pro', 'op-lung-chong-soc-magsafe-pro', 'PK-CASE-MAG', 'ShieldX',
     'Viền đệm khí chống rơi 2m, phủ lớp chống ố vàng lâu dài.',
     'Tương thích hoàn toàn với sạc từ tính MagSafe, viền camera nhô cao bảo vệ ống kính tối đa.',
     249000.00, 75, 80, 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Giá đỡ điện thoại từ tính kẹp cửa gió ô tô', 'gia-do-dien-thoai-o-to-tu-tinh', 'PK-CAR-MAG', 'BaseGo',
     'Nam châm N52 lực hút siêu chắc, xoay 360 độ linh hoạt.',
     'Thiết kế hợp kim nhôm nguyên khối, ngàm kẹp chắc chắn không rung lắc trên mọi cung đường.',
     290000.00, 36, 150, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Đế sạc không dây 3 trong 1 gập gọn du lịch', 'de-sac-khong-day-3-in-1-gap-gon', 'PK-DOCK-3IN1', 'AnkerLab',
     'Sạc cùng lúc điện thoại, đồng hồ thông minh và tai nghe không dây.',
     'Gấp gọn bỏ túi chỉ dày 2cm, tặng kèm củ sạc 30W và cáp USB-C 1.5m.',
     1190000.00, 19, 320, 'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?auto=format&fit=crop&w=800&q=80'),

    -- ===== 2. Laptop & Thiết bị làm việc (6 sản phẩm) =====
    ('laptop-thiet-bi-lam-viec', 'Bàn phím cơ không dây Aluminum 75% Gasket', 'ban-phim-co-aluminum-75-gasket', 'LT-KB-AL75', 'KeyFlow',
     'Khung nhôm CNC cao cấp, 3 chế độ kết nối, pin 4000mAh.',
     'Trang bị switch Linear gõ êm, mạch xuôi hot-swap 5 pin, keycap PBT double-shot chống bóng.',
     2190000.00, 22, 1350, 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Chuột công thái học không dây ErgoMaster 3S', 'chuot-cong-thai-hoc-ergomaster-3s', 'LT-MOU-ERGO', 'LogiTechPro',
     'Cảm biến 8000 DPI hoạt động trên mặt kính, click yên tĩnh 90%.',
     'Con lăn từ tính siêu nhanh, kết nối tối đa 3 thiết bị cùng lúc qua Bluetooth hoặc đầu thu USB.',
     1850000.00, 34, 210, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Hub chuyển đổi USB-C 8 trong 1 HDMI 4K 60Hz', 'hub-chuyen-doi-usbc-8-in-1-4k', 'LT-HUB-8IN1', 'UgreenLab',
     'Hỗ trợ xuất hình 4K@60Hz, mạng LAN Gigabit và sạc PD 100W.',
     'Vỏ nhôm tản nhiệt nhanh, 2 cổng USB 3.2 tốc độ 10Gbps, khe đọc thẻ SD/TF tốc độ cao.',
     790000.00, 52, 140, 'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Giá đỡ Laptop hợp kim nhôm xoay 360 độ', 'gia-do-laptop-nhom-xoay-360', 'LT-STD-360', 'DeskCraft',
     'Chịu tải 8kg, nâng cao tầm mắt giảm mỏi cổ vai gáy.',
     'Phù hợp laptop 11 đến 17 inch, đế xoay 360 độ mượt mà, đệm silicon chống trượt chắc chắn.',
     450000.00, 40, 820, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Đèn màn hình treo Monitor Light Bar Pro', 'den-treo-man-hinh-light-bar-pro', 'LT-BAR-PRO', 'DeskCraft',
     'Ánh sáng bất đối xứng không gây chói màn hình, điều khiển không dây.',
     'Chỉ số hoàn màu Ra95+, tùy chỉnh nhiệt độ màu 2700K-6500K và độ sáng bằng núm xoay không dây.',
     950000.00, 27, 560, 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Ổ cứng SSD di động NVMe 1TB tốc độ 1050MB/s', 'o-cung-ssd-di-dong-nvme-1tb', 'LT-SSD-1TB', 'SandFlow',
     'Chống nước bụi IP65, chống sốc 2m, mã hóa phần cứng AES-256.',
     'Tốc độ đọc ghi lên tới 1050MB/s qua USB 3.2 Gen 2, phù hợp dựng video 4K và sao lưu dữ liệu.',
     2390000.00, 16, 120, 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80'),

    -- ===== 3. Âm thanh & Tai nghe (6 sản phẩm) =====
    ('am-thanh-tai-nghe', 'Tai nghe True Wireless AirPods Style ANC', 'tai-nghe-tws-anc-pro-gen2', 'AT-TWS-ANC2', 'SonicLab',
     'Chống ồn chủ động 42dB, xuyên âm tự nhiên, pin tổng 36 giờ.',
     'Driver titanium 11mm âm bass sâu, chống nước IPX5, 6 micro lọc ồn AI đàm thoại rõ nét.',
     1290000.00, 48, 130, 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Loa Bluetooth di động BassBoom 30W IP67', 'loa-bluetooth-bassboom-30w-ip67', 'AT-SPK-30W', 'SoundWave',
     'Công suất 30W mạnh mẽ, chống nước bụi IP67, pin phát nhạc 20 giờ.',
     'Hỗ trợ ghép đôi 2 loa Stereo TWS, có dây đeo tiện mang đi dã ngoại và tiệc ngoài trời.',
     1450000.00, 31, 780, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Tai nghe kiểm âm phòng thu Studio Monitor M50', 'tai-nghe-kiem-am-studio-m50', 'AT-MON-M50', 'AudioCore',
     'Âm thanh trung thực chi tiết, chụp tai xoay 90 độ, cáp tháo rời.',
     'Driver 45mm nam châm neodymium, đi kèm 2 dây cáp (dây thẳng 3m và dây xoắn) cùng jack 6.3mm.',
     2890000.00, 14, 490, 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Micro thu âm USB Condenser Podcast Pro', 'micro-thu-am-usb-podcast-pro', 'AT-MIC-USB', 'AudioCore',
     'Cắm là chạy qua USB-C, nút tắt tiếng cảm ứng và jack nghe kiểm âm.',
     'Hướng thu Cardioid lọc tạp âm phòng hiệu quả, lý tưởng cho họp online, livestream và làm podcast.',
     1150000.00, 25, 520, 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Loa để bàn gỗ cổ điển RetroSound 40W', 'loa-de-ban-go-retrosound-40w', 'AT-RETRO-40W', 'SoundWave',
     'Thùng gỗ MDF phủ vân sồi, núm chỉnh Bass/Treble vật lý tinh tế.',
     'Kết nối Bluetooth 5.3, AUX 3.5mm và Optical, vừa nghe nhạc hay vừa trang trí góc làm việc.',
     2650000.00, 12, 2200, 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Tai nghe thể thao dẫn truyền xương OpenRun', 'tai-nghe-the-thao-openrun-ip68', 'AT-BONE-RUN', 'SonicLab',
     'Thiết kế mở tai an toàn khi chạy bộ, siêu nhẹ 26g, chống nước IP68.',
     'Khung titan dẻo ôm chắc đầu không rơi khi vận động mạnh, sạc nhanh 10 phút nghe 2 giờ.',
     1690000.00, 20, 160, 'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80'),

    -- ===== 4. Thời trang & Balo (6 sản phẩm) =====
    ('thoi-trang-balo', 'Balo Laptop chống nước 16 inch Urban Pack', 'balo-laptop-chong-nuoc-urban-pack', 'TT-BALO-16', 'NordicWear',
     'Vải Cordura trượt nước, ngăn chống sốc laptop 16 inch riêng biệt.',
     'Dung tích 22L nhiều ngăn thông minh, đệm lưng thoáng khí và dây gài vali tiện lợi khi công tác.',
     890000.00, 38, 880, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Áo thun Cotton Supima cổ tròn form Regular', 'ao-thun-cotton-supima-regular', 'TT-TEE-SUP', 'NordicWear',
     '100% Cotton Supima định lượng 240gsm, đứng form không xù lông.',
     'Mềm mịn thoáng mát suốt cả ngày, bo cổ dày dặn không bai dão sau nhiều lần giặt máy.',
     290000.00, 95, 250, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Túi đeo chéo công nghệ Tech Sling 5L', 'tui-deo-cheo-tech-sling-5l', 'TT-SLING-5L', 'UrbanCarry',
     'Vừa iPad 11 inch, khóa nam châm Fidlock mở nhanh bằng 1 tay.',
     'Chất liệu vải tái chế chống thấm nhẹ, khóa kéo YKK AquaGuard bảo vệ thiết bị điện tử khi đi mưa.',
     620000.00, 42, 410, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Áo sơ mi Linen tay dài thoáng mát Minimal', 'ao-so-mi-linen-tay-dai-minimal', 'TT-SHIRT-LIN', 'NordicWear',
     'Chất liệu 70% Linen tự nhiên pha 30% Cotton giảm nhăn hiệu quả.',
     'Kiểu dáng tối giản hiện đại, phù hợp cả đi làm văn phòng lẫn đi chơi cuối tuần.',
     490000.00, 54, 280, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Túi chống sốc Laptop 14 inch đệm lông cừu', 'tui-chong-soc-laptop-14-inch', 'TT-SLV-14', 'UrbanCarry',
     'Lớp lót nhung siêu mịn chống trầy, góc đệm CornerArmor chống va đập.',
     'Ngăn phụ phía trước đựng vừa sạc, chuột và sổ tay, khóa kéo mượt mà bền bỉ.',
     340000.00, 60, 290, 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Mũ lưỡi trai vải Kaki washed phong cách Classic', 'mu-luoi-trai-kaki-washed-classic', 'TT-CAP-WASH', 'NordicWear',
     'Chất vải Kaki cotton 100% thoáng khí, khóa đồng điều chỉnh cỡ đầu.',
     'Form mũ mềm ôm đầu tự nhiên, dễ phối với mọi trang phục hàng ngày.',
     195000.00, 80, 120, 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80'),

    -- ===== 5. Gia dụng & Đời sống (6 sản phẩm) =====
    ('gia-dung-doi-song', 'Đèn bàn LED chống cận cảm ứng gập gọn', 'den-ban-led-chong-can-cam-ung', 'GD-LAMP-LED', 'LumiHome',
     'Ánh sáng chuẩn AA không nhấp nháy, 5 mức sáng, cổng sạc USB tích hợp.',
     'Thân đèn hợp kim nhôm gập 180 độ tiết kiệm diện tích, chế độ hẹn giờ tắt 45 phút bảo vệ mắt.',
     520000.00, 44, 650, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Máy lọc không khí để bàn HEPA H13 Mini', 'may-loc-khong-khi-de-ban-hepa-h13', 'GD-AIR-H13', 'PureLife',
     'Lọc 99.97% bụi mịn PM2.5 và phấn hoa, độ ồn siêu thấp 24dB.',
     'Phù hợp phòng ngủ và bàn làm việc 15-20m2, có khay nhỏ tinh dầu thư giãn.',
     1250000.00, 23, 1450, 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Ly giữ nhiệt inox 316 có ống hút 900ml', 'ly-giu-nhiet-inox-316-900ml', 'GD-CUP-900', 'ThermoPure',
     'Giữ đá lạnh 24 giờ không đổ mồ hôi thành ly, có tay cầm tiện lợi.',
     'Thiết kế đáy thuôn vừa khay để cốc ô tô, tặng kèm ống hút inox và cọ vệ sinh.',
     360000.00, 72, 460, 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Ấm đun nước cổ ngỗng pha cà phê Pour Over 800ml', 'am-dun-co-ngong-pour-over-800ml', 'GD-KET-800', 'BrewCraft',
     'Kiểm soát nhiệt độ chính xác từng độ C từ 40°C đến 100°C.',
     'Thân thép không gỉ 304 sơn đen mờ sang trọng, vòi cổ ngỗng rót dòng nước chuẩn cho pha cà phê và trà.',
     1190000.00, 18, 1150, 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Cân sức khỏe điện tử thông minh Bluetooth 13 chỉ số', 'can-suc-khoe-thong-minh-bluetooth', 'GD-SCALE-BT', 'PureLife',
     'Đo cân nặng, BMI, tỷ lệ mỡ, cơ bắp và đồng bộ app điện thoại.',
     'Mặt kính cường lực 6mm chịu tải 180kg, màn hình LED ẩn hiện đại sắc nét.',
     390000.00, 50, 1300, 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Máy khuếch tán tinh dầu sóng siêu âm vân gỗ 400ml', 'may-khuech-tan-tinh-dau-400ml', 'GD-DIFF-400', 'LumiHome',
     'Phun sương mịn tạo ẩm, đèn ngủ 7 màu dịu mắt, tự ngắt khi cạn nước.',
     'Hoạt động liên tục 10 giờ, hẹn giờ 1h/3h/6h giúp thư giãn và khử mùi phòng hiệu quả.',
     420000.00, 39, 540, 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80')
) AS v (
    category_slug, name, slug, sku, brand, short_description, description,
    price, stock_quantity, weight_grams, image_url
)
JOIN public.categories c ON c.slug = v.category_slug
ON CONFLICT (sku) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    name = EXCLUDED.name,
    brand = EXCLUDED.brand,
    short_description = EXCLUDED.short_description,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    weight_grams = EXCLUDED.weight_grams,
    image_url = EXCLUDED.image_url,
    updated_at = now();

COMMIT;
