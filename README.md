# Web Giao Hàng Thương Mại (Monorepo)

Cấu trúc dự án:
- `backend/`: REST API Monolith — **Java 25**, **Spring Boot 4.2.0**, **Maven**, **PostgreSQL**, **Spring Data JPA (Hibernate 7)**, **Spring Security (JWT Stateless)**, **Lombok**, **Validation**.
- `frontend/`: **Next.js** (App Router) kết nối tới Backend qua `NEXT_PUBLIC_API_URL`.
- `docs/`: Tài liệu đặc tả theo từng chức năng (`docs/<feature>/spec.md`). Xem [docs/README.md](./docs/README.md).
- `docker-compose.yml`: PostgreSQL 17 cho môi trường dev.

## 1. Yêu cầu môi trường
- **JDK 25** (cấu hình `JAVA_HOME` và `PATH`)
- **Maven 3.9+**
- **Docker** (chạy PostgreSQL qua `docker-compose.yml`)
- **Node.js 20+ / npm** (cho `frontend/`)

## 2. Cấu hình môi trường & Database (PostgreSQL)

Sao chép file biến môi trường:
```powershell
Copy-Item .env.example .env
```
*(Linux/macOS: `cp .env.example .env`)*

Khởi chạy / dừng PostgreSQL:
```bash
# Bật database chạy nền
docker compose up -d

# Kiểm tra trạng thái container
docker compose ps

# Xem log database
docker compose logs -f postgres

# Dừng container (giữ dữ liệu)
docker compose down
```

## 3. Lệnh build & chạy local — Backend (`backend/`)

```bash
cd backend

# Tải dependencies & biên dịch (skip tests)
mvn clean compile

# Chạy unit/integration test
mvn test

# Build file JAR (bỏ qua test)
mvn clean package -DskipTests

# Build file JAR đầy đủ (kèm test)
mvn clean package

# Chạy ứng dụng ở môi trường dev (mặc định port 8080)
mvn spring-boot:run

# Chạy ứng dụng từ file JAR đã build
java -jar target/giaohang-backend-0.0.1-SNAPSHOT.jar

# Chạy với profile prod
java -jar target/giaohang-backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod
```

## 4. Lệnh build & chạy local — Frontend (`frontend/`)

> **Lưu ý:** Thư mục `frontend/` hiện chứa file starter (`.env.local.example`, `src/lib/api.ts`, `src/types/api.ts`). Sau khi khởi tạo đầy đủ project Next.js (`package.json`), bạn dùng các lệnh chuẩn sau:

Sao chép biến môi trường FE:
```powershell
Copy-Item frontend/.env.local.example frontend/.env.local
```
*(Linux/macOS: `cp frontend/.env.local.example frontend/.env.local`)*

```bash
cd frontend

# Cài đặt dependencies
npm install

# Chạy dev server (mặc định http://localhost:3000)
npm run dev

# Kiểm tra lint
npm run lint

# Build production
npm run build

# Chạy bản build production
npm run start
```

## 5. API mẫu sẵn có
- `POST /api/v1/auth/register` — Đăng ký tài khoản
- `POST /api/v1/auth/login` — Đăng nhập lấy JWT
- `POST /api/v1/auth/refresh` — Làm mới access token
- `GET /api/v1/users/me` — Lấy thông tin user hiện tại (cần header `Authorization: Bearer <accessToken>`)
