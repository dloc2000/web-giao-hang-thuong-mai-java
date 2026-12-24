-- ============================================================================
-- Seed Data: +50 Products cho 5 Categories hiện có (10 sản phẩm / danh mục)
-- Không tạo thêm category mới. Chạy trực tiếp bằng psql -f (UTF-8)
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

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
    -- ===== 1. Điện thoại & Phụ kiện (+10 sản phẩm) =====
    ('dien-thoai-phu-kien', 'Củ sạc nhanh GaN 100W 4 cổng đa năng', 'cu-sac-nhanh-gan-100w-4-cong', 'PK-07', 'VoltPro',
     'Sạc đồng thời 2 laptop và 2 điện thoại, chia dòng thông minh.',
     'Trang bị 3 cổng USB-C PD 100W và 1 cổng USB-A QC 3.0, chân cắm gập gọn tiện mang công tác.',
     850000.00, 35, 230, 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Pin sạc dự phòng 20.000mAh sạc nhanh 65W', 'pin-du-phong-20000mah-65w', 'PK-08', 'AnkerLab',
     'Sạc được cho MacBook Air, màn hình LED hiển thị phần trăm pin.',
     'Lõi pin Lithium-Polymer an toàn, 2 cổng USB-C in/out công suất 65W, đạt chuẩn mang lên máy bay.',
     1290000.00, 26, 420, 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Kính cường lực chống nhìn trộm Full viền 9H', 'kinh-cuong-luc-chong-nhin-trom-9h', 'PK-09', 'ShieldX',
     'Góc chống nhìn trộm 28 độ, phủ nano hạn chế bám vân tay.',
     'Đi kèm khung tự dán thông minh không bọt khí, độ cứng 9H chống trầy xước vượt trội.',
     189000.00, 140, 60, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Cáp sạc nhanh USB-C to Lightning MFi 1.5m', 'cap-sac-usbc-to-lightning-mfi-15m', 'PK-10', 'VoltPro',
     'Đạt chuẩn Apple MFi, hỗ trợ sạc nhanh 27W ổn định không báo lỗi.',
     'Vỏ bọc dù chống rối, đầu cắm gia cố hợp kim kẽm bền bỉ qua 25.000 lần uốn gập.',
     220000.00, 88, 75, 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Gậy chụp ảnh Tripod Bluetooth mini điều khiển từ xa', 'gay-chup-anh-tripod-bluetooth-mini', 'PK-11', 'BaseGo',
     'Kéo dài tối đa 1.3m, gấp gọn chỉ 21cm, remote Bluetooth rời.',
     'Thân hợp kim nhôm nhẹ chắc chắn, xoay ngang dọc 360 độ phù hợp quay vlog và du lịch.',
     320000.00, 52, 240, 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Quạt sò lạnh tản nhiệt điện thoại MagSafe RGB', 'quat-so-lanh-tan-nhiet-magsafe', 'PK-12', 'FrostTech',
     'Làm lạnh nhanh giảm 15 độ C trong 30 giây, gắn từ tính tiện lợi.',
     'Độ ồn thấp dưới 30dB không ảnh hưởng mic khi chơi game, kèm ngàm kẹp cho mọi dòng máy.',
     390000.00, 40, 145, 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Ví da từ tính gắn lưng điện thoại MagSafe 3 ngăn', 'vi-da-tu-tinh-magsafe-3-ngan', 'PK-13', 'ShieldX',
     'Da thuần chay cao cấp, đựng 3 thẻ ATM, kiêm chân đế xem phim.',
     'Tích hợp lớp chắn RFID chống đọc trộm thẻ ngân hàng, nam châm hút cực chắc.',
     275000.00, 64, 70, 'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Tẩu sạc ô tô siêu nhanh 75W 2 cổng USB-C', 'tau-sac-o-to-sieu-nhanh-75w', 'PK-14', 'BaseGo',
     'Thiết kế chìm gọn gàng vào ổ tẩu, vòng đèn LED dịu ban đêm.',
     'Hỗ trợ sạc nhanh PD 45W + 30W đồng thời, tương thích xe con 12V và xe tải 24V.',
     260000.00, 58, 95, 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Túi chống nước điện thoại IPX8 đi biển cảm ứng nhạy', 'tui-chong-nuoc-dien-thoai-ipx8', 'PK-15', 'ShieldX',
     'Chống nước sâu 10m chuẩn IPX8, chụp ảnh dưới nước rõ nét.',
     'Khóa gài kép an toàn tuyệt đối, kèm dây đeo cổ chắc chắn cho hoạt động bơi lội.',
     129000.00, 110, 65, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80'),

    ('dien-thoai-phu-kien', 'Bút cảm ứng Stylus sạc từ tính cho iPad', 'but-cam-ung-stylus-sac-tu-tinh', 'PK-16', 'AnkerLab',
     'Chống tì tay Palm Rejection, nhận diện độ nghiêng nét vẽ mượt.',
     'Sạc đầy trong 30 phút dùng liên tục 10 giờ, tặng kèm 2 ngòi thay thế chính hãng.',
     540000.00, 33, 85, 'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?auto=format&fit=crop&w=800&q=80'),

    -- ===== 2. Laptop & Thiết bị làm việc (+10 sản phẩm) =====
    ('laptop-thiet-bi-lam-viec', 'Bàn phím cơ Low-Profile không dây SlimKey 84', 'ban-phim-co-low-profile-slimkey-84', 'LT-07', 'KeyFlow',
     'Siêu mỏng 16mm dễ bỏ balo, switch cơ thấp gõ nhẹ êm ái.',
     'Tương thích hoàn hảo macOS và Windows, đèn nền trắng tinh tế, pin dùng 3 tuần không bật LED.',
     1990000.00, 29, 680, 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Chuột dọc công thái học Vertical Pro chống mỏi cổ tay', 'chuot-doc-cong-thai-hoc-vertical-pro', 'LT-08', 'LogiTechPro',
     'Góc nghiêng 57 độ chuẩn y khoa giúp giảm áp lực ống cổ tay.',
     'Kết nối Bluetooth 5.2 + 2.4GHz, 4 mức DPI đến 4000, sạc nhanh USB-C dùng 60 ngày.',
     1150000.00, 31, 185, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Thảm trải bàn da PU cao cấp 90x40cm chống thấm', 'tham-trai-ban-da-pu-90x40cm', 'LT-09', 'DeskCraft',
     'Bề mặt mịn rê chuột mượt mà, chống thấm nước dễ lau chùi.',
     'Đế cao su chống trượt bám bàn chắc chắn, viền bo ép nhiệt không bong tróc.',
     245000.00, 85, 480, 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Arm màn hình khí nén đơn chịu tải 9kg ProMount', 'arm-man-hinh-khi-nen-9kg-promount', 'LT-10', 'DeskCraft',
     'Tương thích màn hình 17-32 inch chuẩn VESA 75x75 và 100x100.',
     'Nâng hạ xoay 360 độ nhẹ nhàng bằng piston khí nén, giấu dây gọn gàng bên trong thân arm.',
     690000.00, 24, 2400, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Webcam Full HD 1080p 60fps kèm micro lọc ồn kép', 'webcam-full-hd-1080p-60fps-mic-kep', 'LT-11', 'LogiTechPro',
     'Tự động lấy nét và cân bằng ánh sáng trong phòng thiếu sáng.',
     'Cắm USB nhận ngay không cần cài driver, có nắp gạt che ống kính bảo vệ quyền riêng tư.',
     990000.00, 30, 210, 'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Kệ nâng màn hình gỗ óc chó kèm khay phụ kiện', 'ke-nang-man-hinh-go-oc-cho', 'LT-12', 'DeskCraft',
     'Gỗ óc chó tự nhiên phủ dầu bảo vệ, tối ưu không gian bàn làm việc.',
     'Chiều dài 90cm để vừa màn hình và loa, gầm kệ cất gọn bàn phím cơ khi không sử dụng.',
     1350000.00, 15, 3100, 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Cáp xuất hình USB-C to DisplayPort 8K 60Hz dài 2m', 'cap-usbc-to-displayport-8k-2m', 'LT-13', 'UgreenLab',
     'Hỗ trợ 8K@60Hz và 4K@144Hz cho màn hình đồ họa và gaming.',
     'Lõi đồng nguyên chất chống nhiễu đa lớp, đầu cắm mạ vàng truyền tín hiệu ổn định.',
     340000.00, 47, 130, 'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Bàn kê tay gỗ tự nhiên cho bàn phím cơ 75%', 'ban-ke-tay-go-ban-phim-75', 'LT-14', 'KeyFlow',
     'Độ nghiêng công thái học 6 độ giúp gõ phím cả ngày không mỏi.',
     'Chế tác từ gỗ tần bì nguyên khối bo cạnh mềm mại, đáy dán 4 chân chống trượt.',
     280000.00, 55, 350, 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Bộ vệ sinh Laptop & Bàn phím 7 trong 1 đa năng', 'bo-ve-sinh-laptop-ban-phim-7-in-1', 'LT-15', 'DeskCraft',
     'Gồm chổi mềm, kẹp nhổ keycap, bình xịt màn hình và đầu lau tai nghe.',
     'Thiết kế hộp trượt nhỏ gọn bằng lòng bàn tay, làm sạch bụi bẩn nhanh chóng mọi khe phím.',
     115000.00, 130, 110, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80'),

    ('laptop-thiet-bi-lam-viec', 'Đế tản nhiệt Laptop 6 quạt siêu êm kèm giá nâng 7 nấc', 'de-tan-nhiet-laptop-6-quat', 'LT-16', 'FrostTech',
     'Giảm 8-12 độ C khi render hoặc chơi game, có 2 cổng USB mở rộng.',
     'Mặt lưới kim loại thoáng khí, điều chỉnh tốc độ quạt bằng bánh xe tiện lợi.',
     420000.00, 38, 890, 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80'),

    -- ===== 3. Âm thanh & Tai nghe (+10 sản phẩm) =====
    ('am-thanh-tai-nghe', 'Tai nghe chụp tai Bluetooth gấp gọn LiteBeat 50H', 'tai-nghe-chup-tai-litebeat-50h', 'AT-07', 'SonicLab',
     'Pin trâu 50 giờ nghe nhạc, đệm tai da protein mềm nhẹ 195g.',
     'Hỗ trợ kết nối 2 thiết bị song song và chế độ cắm dây 3.5mm khi hết pin.',
     890000.00, 42, 310, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Loa Soundbar để bàn máy tính Stereo 20W RGB', 'loa-soundbar-may-tinh-20w', 'AT-08', 'SoundWave',
     'Thiết kế thanh mảnh đặt gọn dưới màn hình, âm thanh vòm sống động.',
     'Kết nối Bluetooth 5.3 hoặc cáp USB-C truyền âm thanh số không nhiễu.',
     680000.00, 36, 920, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Tai nghe In-Ear Hi-Fi dây rời IEM Crystal Pro', 'tai-nghe-in-ear-hifi-iem-crystal', 'AT-09', 'AudioCore',
     'Driver lai 1DD + 1BA tách bạch dải âm, dây đồng mạ bạc chống rối.',
     'Phù hợp nghe nhạc Lossless và chơi game định vị bước chân chuẩn xác.',
     740000.00, 50, 120, 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Micro cài áo không dây kép 2 người quay Video USB-C', 'micro-cai-ao-khong-day-kep-usbc', 'AT-10', 'AudioCore',
     'Khoảng cách thu sóng 50m, hộp sạc kiêm lưu trữ dùng 24 giờ.',
     'Tích hợp chip lọc ồn 3 cấp độ, tương thích trực tiếp điện thoại Android, iPhone 15/16 và Laptop.',
     950000.00, 28, 170, 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Loa Bluetooth mini móc balo PocketSound 10W', 'loa-bluetooth-mini-pocketsound-10w', 'AT-11', 'SoundWave',
     'Nhỏ gọn trong lòng bàn tay, chống nước IP67, có móc leo núi.',
     'Âm lượng lớn bất ngờ so với kích thước, thời lượng pin 12 giờ liên tục.',
     520000.00, 65, 290, 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'DAC giải mã âm thanh USB-C to 3.5mm Hi-Res 32bit', 'dac-giai-ma-usbc-35mm-hires', 'AT-12', 'AudioCore',
     'Chip giải mã CX31993 32bit/384kHz kéo khỏe tai nghe trở kháng cao.',
     'Vỏ nhôm CNC siêu nhỏ, nâng cấp chất âm rõ rệt cho điện thoại và laptop.',
     295000.00, 74, 45, 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Tai nghe Gaming không dây độ trễ thấp 2.4GHz HyperXPro', 'tai-nghe-gaming-khong-day-24ghz', 'AT-13', 'SonicLab',
     'Độ trễ siêu thấp 15ms qua USB dongle, âm thanh vòm 7.1.',
     'Micro rời lọc ồn ClearCast, đệm tai vải thoáng khí đeo lâu không nóng tai.',
     1590000.00, 22, 430, 'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Giá treo tai nghe hợp kim nhôm kèm khay để phụ kiện', 'gia-treo-tai-nghe-nhom-de-ban', 'AT-14', 'DeskCraft',
     'Đệm silicon cong ôm theo headband tránh hằn đệm tai nghe.',
     'Đế nặng chắc chắn chống đổ, giữ góc làm việc luôn gọn gàng.',
     230000.00, 68, 340, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Loa hội nghị Bluetooth 360 độ cho phòng họp online', 'loa-hoi-nghi-bluetooth-360-do', 'AT-15', 'SoundWave',
     '6 micro đa hướng thu giọng nói rõ trong bán kính 5m, khử tiếng vọng.',
     'Kết nối Zoom, Teams, Google Meet chỉ bằng 1 chạm, pin đàm thoại 18 giờ.',
     2150000.00, 14, 480, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80'),

    ('am-thanh-tai-nghe', 'Hộp đựng tai nghe chụp tai chống sốc EVA cứng', 'hop-dung-tai-nghe-chong-soc-eva', 'AT-16', 'UrbanCarry',
     'Vỏ EVA ép cứng chống đè bẹp, lớp lót nhung chống trầy xước.',
     'Có ngăn lưới đựng dây sạc và jack chuyển, vừa hầu hết tai nghe chụp tai gấp gọn.',
     185000.00, 77, 220, 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80'),

    -- ===== 4. Thời trang & Balo (+10 sản phẩm) =====
    ('thoi-trang-balo', 'Balo du lịch mở rộng 35L chuẩn hành lý xách tay', 'balo-du-lich-mo-rong-35l', 'TT-07', 'UrbanCarry',
     'Mở khóa 180 độ như vali, ngăn laptop 17 inch và ngăn giày riêng.',
     'Vải chống nước mật độ cao, đai trợ lực ngực và hông giúp mang đồ nặng không đau vai.',
     1390000.00, 21, 1320, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Áo Polo thể thao sợi Cafe khử mùi thoáng khí', 'ao-polo-soi-cafe-khu-mui', 'TT-08', 'NordicWear',
     'Vải dệt từ bã cà phê tự nhiên khử mùi, chống tia UV UPF 50+.',
     'Co giãn 4 chiều thoải mái vận động, cổ áo dệt phẳng không cong vênh.',
     390000.00, 70, 240, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Áo Hoodie nỉ bông Heavyweight 400gsm Minimal', 'ao-hoodie-ni-bong-heavyweight-400gsm', 'TT-09', 'NordicWear',
     'Form boxy hiện đại, mũ 2 lớp dày dặn giữ ấm cực tốt.',
     'Chất nỉ cotton 400gsm ít xù lông, túi kangaroo rộng kèm túi nhỏ giấu bên trong.',
     650000.00, 44, 620, 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Quần Jogger vải dù co giãn 4 chiều trượt nước', 'quan-jogger-vai-du-co-gian-4-chieu', 'TT-10', 'NordicWear',
     'Siêu nhẹ mau khô, túi khóa kéo an toàn đựng điện thoại khi chạy bộ.',
     'Cạp chun phối dây rút chắc chắn, phù hợp tập gym, đi du lịch và mặc hàng ngày.',
     450000.00, 62, 310, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Túi Tote vải Canvas dày 16oz có ngăn Laptop 15 inch', 'tui-tote-canvas-16oz-laptop-15', 'TT-11', 'UrbanCarry',
     'Có khóa kéo miệng túi, 2 ngăn bình nước bên hông và ngăn đệm laptop.',
     'Vải canvas mộc dày dặn đứng form, quai đeo bản rộng êm vai.',
     320000.00, 58, 420, 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Túi đựng phụ kiện công nghệ Tech Pouch chống sốc', 'tui-dung-phu-kien-tech-pouch', 'TT-12', 'UrbanCarry',
     'Mở dạng đàn xếp 12 ngăn nhỏ, đựng gọn củ sạc, cáp, SSD, chuột.',
     'Vải chống nước nhẹ, dễ dàng tìm phụ kiện ngay lập tức không rối dây.',
     360000.00, 49, 260, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Áo khoác Bomber chống gió 2 lớp Urban Classic', 'ao-khoac-bomber-chong-gio-2-lop', 'TT-13', 'NordicWear',
     'Cản gió tốt, lót lưới thoáng khí, có túi khóa kéo trên tay áo.',
     'Khóa kéo kim loại mượt mà, bo gấu và cổ tay ôm gọn tôn dáng.',
     790000.00, 32, 540, 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Ví da bò thật dáng đứng tối giản chống RFID', 'vi-da-bo-that-dang-dung-rfid', 'TT-14', 'UrbanCarry',
     'Da bò Full-Grain càng dùng càng bóng đẹp, thiết kế mỏng gọn không cộm túi.',
     '8 khe đựng thẻ, 2 ngăn tiền mặt rộng rãi, tặng kèm hộp quà sang trọng.',
     490000.00, 46, 140, 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Thắt lưng da tự động mặt khóa hợp kim xước mờ', 'that-lung-da-tu-dong-mat-khoa-nham', 'TT-15', 'NordicWear',
     'Khóa tăng tự động chỉnh từng milimet, không cần đục lỗ dây.',
     'Phù hợp quần tây công sở và quần jeans, dễ dàng cắt ngắn theo vòng eo.',
     380000.00, 53, 250, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80'),

    ('thoi-trang-balo', 'Bộ 5 đôi tất cổ trung Cotton kháng khuẩn khử mùi', 'bo-5-doi-tat-cotton-khang-khuan', 'TT-16', 'NordicWear',
     '80% Cotton chải kỹ thấm hút mồ hôi, đệm gót chân êm ái khi đi giày sneaker.',
     'Bo cổ co giãn vừa vặn không để lại vết hằn, 5 màu trung tính dễ phối đồ.',
     149000.00, 125, 190, 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80'),

    -- ===== 5. Gia dụng & Đời sống (+10 sản phẩm) =====
    ('gia-dung-doi-song', 'Máy xay sinh tố cầm tay sạc USB-C 6 lưỡi inox 304', 'may-xay-sinh-to-cam-tay-6-luoi', 'GD-07', 'BrewCraft',
     'Xay nhuyễn đá viên và trái cây trong 30 giây, dung tích 450ml.',
     'Sạc đầy xay được 15 ly, tự động ngắt an toàn khi mở nắp, dễ vệ sinh.',
     390000.00, 56, 580, 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Máy pha cà phê viên nén mini áp suất 19 Bar', 'may-pha-ca-phe-vien-nen-19-bar', 'GD-08', 'BrewCraft',
     'Làm nóng trong 25 giây, chiết xuất lớp crema dày chuẩn Espresso Ý.',
     'Bình nước tháo rời 700ml, 2 nút chọn Espresso và Lungo tiện lợi mỗi sáng.',
     2290000.00, 14, 2800, 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Quạt tích điện để bàn xoay tự động pin 10.000mAh', 'quat-tich-dien-de-ban-10000mah', 'GD-09', 'PureLife',
     'Hoạt động liên tục 18 giờ khi mất điện, 4 cấp gió siêu êm.',
     'Động cơ không chổi than bền bỉ, có thể tháo lồng quạt vệ sinh nhanh chóng.',
     490000.00, 41, 780, 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Đèn ngủ cảm biến chuyển động nam châm sạc USB-C', 'den-ngu-cam-bien-chuyen-dong', 'GD-10', 'LumiHome',
     'Tự bật ánh sáng vàng ấm 3000K khi có người đi qua trong bóng tối.',
     'Gắn nam châm vào tủ quần áo, cầu thang, đầu giường không cần khoan tường.',
     165000.00, 95, 160, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Bàn chải điện sóng âm Sonic 5 chế độ chống nước IPX7', 'ban-chai-dien-song-am-sonic-ipx7', 'GD-11', 'PureLife',
     'Tần số 42.000 rung/phút làm sạch mảng bám, hẹn giờ 2 phút chuẩn nha sĩ.',
     'Pin dùng 45 ngày mỗi lần sạc, tặng kèm 4 đầu bàn chải DuPont mềm mại.',
     590000.00, 48, 270, 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Máy tăm nước cầm tay 300ml 4 chế độ chăm sóc nướu', 'may-tam-nuoc-cam-tay-300ml', 'GD-12', 'PureLife',
     'Áp lực tia nước 40-120 PSI làm sạch kẽ răng và mắc cài niềng răng.',
     'Bình chứa tháo rời dễ cọ rửa, đi kèm 5 đầu vòi chuyên dụng và túi đựng du lịch.',
     690000.00, 35, 390, 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Hộp cơm giữ nhiệt chân không 3 ngăn inox 304 1.5L', 'hop-com-giu-nhiet-inox-304-15l', 'GD-13', 'ThermoPure',
     'Giữ nóng thức ăn 6-8 tiếng, gioăng silicon chống tràn tuyệt đối.',
     'Kèm túi giữ nhiệt và bộ đũa thìa inox gọn gàng mang đi làm mỗi ngày.',
     440000.00, 63, 720, 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Ổ cắm điện thông minh 6 lỗ + 3 cổng USB-C chống sét', 'o-cam-dien-thong-minh-6-lo-usbc', 'GD-14', 'LumiHome',
     'Công suất chịu tải 2500W, tự ngắt khi quá tải, vỏ nhựa chống cháy.',
     'Dây dài 2m lõi đồng dày, tích hợp 2 cổng USB-A và 1 cổng USB-C PD 20W tiện lợi.',
     340000.00, 70, 520, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Máy hút bụi cầm tay không dây mini lực hút 12.000Pa', 'may-hut-bui-cam-tay-mini-12000pa', 'GD-15', 'PureLife',
     'Hút sạch bụi bàn phím, sofa và nội thất ô tô, trọng lượng chỉ 520g.',
     'Bộ lọc HEPA rửa được bằng nước, đi kèm đầu hút khe và đầu chổi quét.',
     790000.00, 29, 750, 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80'),

    ('gia-dung-doi-song', 'Nến thơm tinh dầu đậu nành thiên nhiên hương Gỗ Đàn Hương', 'nen-thom-dau-nanh-go-dan-huong', 'GD-16', 'LumiHome',
     'Sáp đậu nành 100% không khói đen, thời gian đốt lên tới 45 giờ.',
     'Hũ thủy tinh mờ sang trọng, hương thơm dịu nhẹ giúp giảm căng thẳng và ngủ ngon.',
     265000.00, 82, 410, 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80')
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
