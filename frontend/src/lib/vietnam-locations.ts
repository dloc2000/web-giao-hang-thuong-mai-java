export interface WardOption {
  code: number;
  name: string;
}

export interface ProvinceV2Option {
  code: number;
  name: string;
  wards: WardOption[];
}

export const FALLBACK_PROVINCES_V2: ProvinceV2Option[] = [
  {
    code: 1,
    name: "Thành phố Hà Nội",
    wards: [
      { code: 1, name: "Phường Ba Đình" },
      { code: 2, name: "Phường Hoàn Kiếm" },
      { code: 3, name: "Phường Cầu Giấy" },
      { code: 4, name: "Phường Đống Đa" },
      { code: 5, name: "Phường Hai Bà Trưng" },
      { code: 6, name: "Phường Thanh Xuân" },
      { code: 7, name: "Phường Hoàng Mai" },
      { code: 8, name: "Phường Tây Hồ" },
      { code: 9, name: "Phường Hà Đông" },
      { code: 10, name: "Phường Long Biên" },
    ],
  },
  {
    code: 79,
    name: "Thành phố Hồ Chí Minh",
    wards: [
      { code: 7901, name: "Phường Sài Gòn" },
      { code: 7902, name: "Phường Tân Định" },
      { code: 7903, name: "Phường Bến Thành" },
      { code: 7904, name: "Phường Bình Thạnh" },
      { code: 7905, name: "Phường Phú Nhuận" },
      { code: 7906, name: "Phường Tân Bình" },
      { code: 7907, name: "Phường Gò Vấp" },
      { code: 7908, name: "Phường Thủ Đức" },
    ],
  },
  {
    code: 48,
    name: "Thành phố Đà Nẵng",
    wards: [
      { code: 4801, name: "Phường Hải Châu" },
      { code: 4802, name: "Phường Thanh Khê" },
      { code: 4803, name: "Phường Sơn Trà" },
      { code: 4804, name: "Phường Ngũ Hành Sơn" },
      { code: 4805, name: "Phường Liên Chiểu" },
    ],
  },
  {
    code: 31,
    name: "Thành phố Hải Phòng",
    wards: [
      { code: 3101, name: "Phường Hồng Bàng" },
      { code: 3102, name: "Phường Ngô Quyền" },
      { code: 3103, name: "Phường Lê Chân" },
      { code: 3104, name: "Phường Hải An" },
    ],
  },
  {
    code: 92,
    name: "Thành phố Cần Thơ",
    wards: [
      { code: 9201, name: "Phường Ninh Kiều" },
      { code: 9202, name: "Phường Cái Răng" },
      { code: 9203, name: "Phường Bình Thủy" },
    ],
  },
];

let cachedProvincesV2: ProvinceV2Option[] | null = null;

/**
 * Chuẩn hóa tên Tỉnh/Thành phố cho API GHTK.
 */
export function normalizeProvinceForGhtk(provinceName: string): string {
  const trimmed = provinceName.trim();
  if (/^Thành phố Hồ Chí Minh$/i.test(trimmed)) {
    return "TP. Hồ Chí Minh";
  }
  return trimmed.replace(/^(Thành phố|Tỉnh)\s+/i, "").trim();
}

/**
 * Tải danh sách Tỉnh/Thành phố -> Phường/Xã theo mô hình hành chính mới 2 cấp (bỏ Quận/Huyện)
 * từ provinces.open-api.vn/api/v2/?depth=2
 */
export async function loadVietnamProvincesV2(): Promise<ProvinceV2Option[]> {
  if (cachedProvincesV2) {
    return cachedProvincesV2;
  }
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch("https://provinces.open-api.vn/api/v2/?depth=2", {
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as ProvinceV2Option[];
    if (Array.isArray(data) && data.length > 0) {
      cachedProvincesV2 = data;
      return data;
    }
  } catch {
    // Fallback gracefully
  }
  return FALLBACK_PROVINCES_V2;
}
