export interface WardOption {
  code: number;
  name: string;
}

export interface DistrictOption {
  code: number;
  name: string;
  wards?: WardOption[];
}

export interface ProvinceOption {
  code: number;
  name: string;
  districts: DistrictOption[];
}

/**
 * Dữ liệu fallback các Tỉnh/Thành phố trọng điểm tại Việt Nam
 * (phòng khi API hành chính công khai không truy cập được).
 */
export const FALLBACK_PROVINCES: ProvinceOption[] = [
  {
    code: 1,
    name: "Thành phố Hà Nội",
    districts: [
      { code: 1, name: "Quận Ba Đình" },
      { code: 2, name: "Quận Hoàn Kiếm" },
      { code: 3, name: "Quận Tây Hồ" },
      { code: 4, name: "Quận Long Biên" },
      { code: 5, name: "Quận Cầu Giấy" },
      { code: 6, name: "Quận Đống Đa" },
      { code: 7, name: "Quận Hai Bà Trưng" },
      { code: 8, name: "Quận Hoàng Mai" },
      { code: 9, name: "Quận Thanh Xuân" },
      { code: 19, name: "Quận Nam Từ Liêm" },
      { code: 21, name: "Quận Bắc Từ Liêm" },
      { code: 268, name: "Quận Hà Đông" },
      { code: 17, name: "Huyện Đông Anh" },
      { code: 18, name: "Huyện Gia Lâm" },
      { code: 20, name: "Huyện Thanh Trì" },
    ],
  },
  {
    code: 79,
    name: "Thành phố Hồ Chí Minh",
    districts: [
      { code: 760, name: "Quận 1" },
      { code: 761, name: "Quận 12" },
      { code: 764, name: "Quận Gò Vấp" },
      { code: 765, name: "Quận Bình Thạnh" },
      { code: 766, name: "Quận Tân Bình" },
      { code: 767, name: "Quận Tân Phú" },
      { code: 768, name: "Quận Phú Nhuận" },
      { code: 769, name: "Thành phố Thủ Đức" },
      { code: 770, name: "Quận 3" },
      { code: 771, name: "Quận 10" },
      { code: 772, name: "Quận 11" },
      { code: 773, name: "Quận 4" },
      { code: 774, name: "Quận 5" },
      { code: 775, name: "Quận 6" },
      { code: 776, name: "Quận 8" },
      { code: 777, name: "Quận Bình Tân" },
      { code: 778, name: "Quận 7" },
      { code: 785, name: "Huyện Bình Chánh" },
      { code: 786, name: "Huyện Nhà Bè" },
    ],
  },
  {
    code: 48,
    name: "Thành phố Đà Nẵng",
    districts: [
      { code: 490, name: "Quận Liên Chiểu" },
      { code: 491, name: "Quận Thanh Khê" },
      { code: 492, name: "Quận Hải Châu" },
      { code: 493, name: "Quận Sơn Trà" },
      { code: 494, name: "Quận Ngũ Hành Sơn" },
      { code: 495, name: "Quận Cẩm Lệ" },
      { code: 497, name: "Huyện Hòa Vang" },
    ],
  },
  {
    code: 31,
    name: "Thành phố Hải Phòng",
    districts: [
      { code: 303, name: "Quận Hồng Bàng" },
      { code: 304, name: "Quận Ngô Quyền" },
      { code: 305, name: "Quận Lê Chân" },
      { code: 306, name: "Quận Hải An" },
      { code: 307, name: "Quận Kiến An" },
      { code: 308, name: "Quận Đồ Sơn" },
      { code: 309, name: "Quận Dương Kinh" },
      { code: 311, name: "Huyện Thủy Nguyên" },
      { code: 312, name: "Huyện An Dương" },
    ],
  },
  {
    code: 92,
    name: "Thành phố Cần Thơ",
    districts: [
      { code: 916, name: "Quận Ninh Kiều" },
      { code: 917, name: "Quận Ô Môn" },
      { code: 918, name: "Quận Bình Thuỷ" },
      { code: 919, name: "Quận Cái Răng" },
      { code: 923, name: "Quận Thốt Nốt" },
    ],
  },
  {
    code: 74,
    name: "Tỉnh Bình Dương",
    districts: [
      { code: 718, name: "Thành phố Thủ Dầu Một" },
      { code: 724, name: "Thành phố Dĩ An" },
      { code: 725, name: "Thành phố Thuận An" },
      { code: 721, name: "Thành phố Bến Cát" },
      { code: 723, name: "Thành phố Tân Uyên" },
    ],
  },
  {
    code: 75,
    name: "Tỉnh Đồng Nai",
    districts: [
      { code: 731, name: "Thành phố Biên Hòa" },
      { code: 732, name: "Thành phố Long Khánh" },
      { code: 737, name: "Huyện Trảng Bom" },
      { code: 740, name: "Huyện Long Thành" },
      { code: 742, name: "Huyện Nhơn Trạch" },
    ],
  },
  {
    code: 27,
    name: "Tỉnh Bắc Ninh",
    districts: [
      { code: 256, name: "Thành phố Bắc Ninh" },
      { code: 261, name: "Thành phố Từ Sơn" },
      { code: 258, name: "Huyện Yên Phong" },
      { code: 259, name: "Thị xã Quế Võ" },
      { code: 260, name: "Huyện Tiên Du" },
    ],
  },
  {
    code: 56,
    name: "Tỉnh Khánh Hòa",
    districts: [
      { code: 568, name: "Thành phố Nha Trang" },
      { code: 569, name: "Thành phố Cam Ranh" },
      { code: 572, name: "Thị xã Ninh Hòa" },
      { code: 574, name: "Huyện Diên Khánh" },
    ],
  },
  {
    code: 40,
    name: "Tỉnh Nghệ An",
    districts: [
      { code: 412, name: "Thành phố Vinh" },
      { code: 413, name: "Thị xã Cửa Lò" },
      { code: 425, name: "Huyện Diễn Châu" },
      { code: 428, name: "Huyện Nghi Lộc" },
      { code: 430, name: "Huyện Hưng Nguyên" },
    ],
  },
];

let cachedProvinces: ProvinceOption[] | null = null;
const cachedWardsByDistrict = new Map<number, WardOption[]>();

/**
 * Chuẩn hóa tên Tỉnh/Thành phố cho API GHTK.
 * VD: "Thành phố Hồ Chí Minh" -> "TP. Hồ Chí Minh", "Thành phố Hà Nội" -> "Hà Nội", "Tỉnh Bình Dương" -> "Bình Dương".
 */
export function normalizeProvinceForGhtk(provinceName: string): string {
  const trimmed = provinceName.trim();
  if (/^Thành phố Hồ Chí Minh$/i.test(trimmed)) {
    return "TP. Hồ Chí Minh";
  }
  return trimmed.replace(/^(Thành phố|Tỉnh)\s+/i, "").trim();
}

export async function loadVietnamProvinces(): Promise<ProvinceOption[]> {
  if (cachedProvinces) {
    return cachedProvinces;
  }
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch("https://provinces.open-api.vn/api/v1/?depth=2", {
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as ProvinceOption[];
    if (Array.isArray(data) && data.length > 0) {
      cachedProvinces = data;
      return data;
    }
  } catch {
    // Fallback gracefully to bundled major provinces
  }
  return FALLBACK_PROVINCES;
}

export async function loadWardsByDistrictCode(districtCode: number): Promise<WardOption[]> {
  if (cachedWardsByDistrict.has(districtCode)) {
    return cachedWardsByDistrict.get(districtCode) ?? [];
  }
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://provinces.open-api.vn/api/v1/d/${districtCode}?depth=2`, {
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
    if (!res.ok) {
      return [];
    }
    const data = (await res.json()) as { wards?: WardOption[] };
    const wards = Array.isArray(data.wards) ? data.wards : [];
    cachedWardsByDistrict.set(districtCode, wards);
    return wards;
  } catch {
    return [];
  }
}
