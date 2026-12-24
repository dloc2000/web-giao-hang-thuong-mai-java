"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  PackageCheck,
  Phone,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  TicketCheck,
  UserRound,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Badge, Input } from "@/components/ui";
import { extractApiErrorMessage, getStoredUser, updateProfileApi } from "@/lib/auth";
import { createMyDeliveryAddress, deleteMyDeliveryAddress, fetchMyDeliveryAddresses, setMyDefaultDeliveryAddress, updateMyDeliveryAddress, type DeliveryAddress } from "@/lib/delivery-address-api";
import { FALLBACK_PROVINCES_V2, loadVietnamProvincesV2, type ProvinceV2Option } from "@/lib/vietnam-locations";
import type { UserResponse } from "@/types/api";

function initials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part.charAt(0).toLocaleUpperCase("vi-VN"))
    .join("");
}

function formatJoinDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa có thông tin";
  return new Intl.DateTimeFormat("vi-VN", { month: "long", year: "numeric" }).format(date);
}

export function ProfileView() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [provinces, setProvinces] = useState<ProvinceV2Option[]>(FALLBACK_PROVINCES_V2);
  const [selectedProvinceCode, setSelectedProvinceCode] = useState<number>(FALLBACK_PROVINCES_V2[0]?.code ?? 0);
  const [selectedWardName, setSelectedWardName] = useState(FALLBACK_PROVINCES_V2[0]?.wards[0]?.name ?? "");
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressLabel, setAddressLabel] = useState("");
  const [addressRecipient, setAddressRecipient] = useState("");
  const [addressPhone, setAddressPhone] = useState("");
  const [addressDetail, setAddressDetail] = useState("");
  const [addressLoading, setAddressLoading] = useState(true);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressError, setAddressError] = useState("");

  const selectedProvince = provinces.find((province) => province.code === selectedProvinceCode) ?? provinces[0];

  async function loadAddresses() {
    setAddressLoading(true);
    setAddressError("");
    try {
      const response = await fetchMyDeliveryAddresses();
      setAddresses(response.data ?? []);
    } catch (error) {
      setAddressError(extractApiErrorMessage(error, "Không thể tải sổ địa chỉ."));
    } finally {
      setAddressLoading(false);
    }
  }

  useEffect(() => {
    setUser(getStoredUser());
    void loadAddresses();
    void loadVietnamProvincesV2().then((list) => {
      if (list.length === 0) return;
      setProvinces(list);
      setSelectedProvinceCode(list[0].code);
      setSelectedWardName(list[0].wards[0]?.name ?? "");
    });
    setReady(true);
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    setFormMessage("");
    try {
      const response = await updateProfileApi({ fullName: fullName.trim(), phone: phone.trim() || undefined });
      if (!response.data) throw new Error("Không nhận được thông tin hồ sơ mới.");
      window.localStorage.setItem("giaohang_user", JSON.stringify(response.data));
      window.dispatchEvent(new Event("giaohang_auth_session_changed"));
      setUser(response.data);
      setEditing(false);
      setFormMessage("Đã cập nhật thông tin hồ sơ.");
    } catch (error) {
      setFormError(extractApiErrorMessage(error, "Không thể cập nhật hồ sơ."));
    } finally {
      setSaving(false);
    }
  }

  function openAddressForm(address?: DeliveryAddress) {
    setEditingAddressId(address?.id ?? null);
    setAddressLabel(address?.label ?? "");
    setAddressRecipient(address?.recipientName ?? user?.fullName ?? "");
    setAddressPhone(address?.recipientPhone ?? user?.phone ?? "");
    setAddressDetail(address?.streetAddress ?? "");
    const province = provinces.find((item) => item.name === address?.province) ?? provinces[0];
    if (province) {
      setSelectedProvinceCode(province.code);
      setSelectedWardName(province.wards.some((ward) => ward.name === address?.ward)
        ? address!.ward : province.wards[0]?.name ?? "");
    }
    setAddressError("");
    setAddressFormOpen(true);
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProvince || !selectedWardName) {
      setAddressError("Vui lòng chọn thành phố và phường/xã.");
      return;
    }
    setAddressSaving(true);
    setAddressError("");
    const existing = addresses.find((item) => item.id === editingAddressId);
    const input = {
      label: addressLabel.trim(),
      recipientName: addressRecipient.trim(),
      recipientPhone: addressPhone.trim(),
      province: selectedProvince.name,
      ward: selectedWardName,
      streetAddress: addressDetail.trim(),
      defaultAddress: existing?.defaultAddress ?? addresses.length === 0,
    };
    try {
      if (editingAddressId) await updateMyDeliveryAddress(editingAddressId, input);
      else await createMyDeliveryAddress(input);
      await loadAddresses();
      setAddressFormOpen(false);
    } catch (error) {
      setAddressError(extractApiErrorMessage(error, "Không thể lưu địa chỉ."));
    } finally {
      setAddressSaving(false);
    }
  }

  async function setDefaultAddress(id: string) {
    try {
      await setMyDefaultDeliveryAddress(id);
      await loadAddresses();
    } catch (error) {
      setAddressError(extractApiErrorMessage(error, "Could not change the default address."));
    }
  }

  async function removeAddress(id: string) {
    try {
      await deleteMyDeliveryAddress(id);
      await loadAddresses();
    } catch (error) {
      setAddressError(extractApiErrorMessage(error, "Không thể xóa địa chỉ."));
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f7f4] text-ink">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-9">
        {!ready ? (
          <div className="h-[420px] animate-pulse rounded-[24px] bg-[#e8eee9]" aria-label="Đang tải hồ sơ" />
        ) : user ? (
          <>
            <section className="relative isolate overflow-hidden rounded-[24px] bg-[#103d2c] text-white shadow-[0_22px_60px_-34px_rgba(7,49,35,0.6)] sm:rounded-[30px]">
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <div className="absolute -right-24 -top-36 h-[420px] w-[420px] rounded-full border border-white/[0.09]" />
                <div className="absolute -right-4 -top-16 h-[280px] w-[280px] rounded-full border border-white/[0.09]" />
                <div className="absolute -bottom-64 left-[33%] h-[470px] w-[470px] rounded-full border border-white/[0.07]" />
                <svg className="absolute inset-0 h-full w-full opacity-70" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" fill="none">
                  <path d="M550 478c-30-114-17-188 91-215 101-25 136-71 119-153-13-64 33-124 121-170" stroke="#83cfa0" strokeWidth="2" strokeDasharray="4 9" />
                  <path d="M721 253c93-23 126 56 221 37 37-7 72-28 105-56" stroke="#83cfa0" strokeWidth="2" strokeDasharray="4 9" />
                  <circle cx="641" cy="263" r="5" fill="#b7ebc6" /><circle cx="760" cy="110" r="5" fill="#b7ebc6" /><circle cx="942" cy="290" r="5" fill="#b7ebc6" />
                </svg>
              </div>

              <div className="relative z-10 flex min-h-[260px] flex-col justify-between gap-8 p-6 sm:min-h-[290px] sm:p-9 lg:flex-row lg:items-end lg:p-11">
                <div className="max-w-xl">
                  <Link href="/" className="mb-7 inline-flex items-center gap-2 text-xs font-medium text-[#b8d9c2] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a8e3b9]">
                    Cửa hàng <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /> Hồ sơ
                  </Link>
                  <h1 className="text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-[2.7rem]">
                    Chào {user.fullName.split(/\s+/).at(-1)}.
                  </h1>
                  <p className="mt-3 max-w-[42ch] text-sm leading-6 text-[#c6decf] sm:text-[15px]">
                    Thông tin tài khoản và hành trình đơn hàng của bạn, gọn trong một nơi.
                  </p>
                  <Link href="/orders" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#b6e8c4] px-5 text-sm font-semibold text-[#113c2a] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white">
                    Xem đơn hàng <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>

              </div>
            </section>

            <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6">
              <section className="rounded-[20px] border border-[#dce5de] bg-white p-5 shadow-[0_8px_24px_-20px_rgba(18,49,34,0.36)] sm:p-7" aria-labelledby="profile-info-title">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e8ede9] pb-5">
                  <div>
                    <h2 id="profile-info-title" className="text-lg font-semibold tracking-[-0.02em] text-[#153c2a]">Thông tin cá nhân</h2>
                    <p className="mt-1 text-sm text-ink-muted">Thông tin gắn với tài khoản của bạn.</p>
                  </div>
                  <button type="button" onClick={() => { setFullName(user.fullName); setPhone(user.phone ?? ""); setEditing((value) => !value); setFormError(""); }} className="rounded-lg border border-[#cddbd0] px-4 py-2 text-sm font-semibold text-brand-800 hover:bg-[#f4f8f5]">{editing ? "Đóng chỉnh sửa" : "Sửa thông tin"}</button>
                </div>

                {formMessage && <p className="mt-4 rounded-xl bg-[#f4f8f5] p-3 text-sm text-[#456453]" role="status">{formMessage}</p>}
                {editing && <form className="mt-5 grid max-w-xl gap-4" onSubmit={saveProfile}>
                  {formError && <p className="rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-sm text-danger" role="alert">{formError}</p>}
                  <Input label="Họ và tên" name="fullName" autoComplete="name" required maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} />
                  <Input label="Số điện thoại" name="phone" type="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(event) => setPhone(event.target.value)} />
                  <div><button disabled={saving} className="rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60">{saving ? "Đang lưu..." : "Lưu thay đổi"}</button></div>
                </form>}

                <dl className="grid gap-x-8 sm:grid-cols-2">
                  <div className="flex gap-3 border-b border-[#edf1ee] py-5 sm:col-span-2">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2f6f3] text-brand-700"><UserRound className="h-4 w-4" aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium text-ink-muted">Họ và tên</dt>
                      <dd className="mt-1 break-words text-sm font-semibold text-ink">{user.fullName}</dd>
                    </div>
                  </div>
                  <div className="flex gap-3 border-b border-[#edf1ee] py-5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2f6f3] text-brand-700"><Mail className="h-4 w-4" aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium text-ink-muted">Email</dt>
                      <dd className="mt-1 break-all text-sm font-medium text-ink">{user.email}</dd>
                    </div>
                  </div>
                  <div className="flex gap-3 border-b border-[#edf1ee] py-5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2f6f3] text-brand-700"><Phone className="h-4 w-4" aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium text-ink-muted">Số điện thoại</dt>
                      <dd className="mt-1 text-sm font-medium text-ink">{user.phone || "Chưa cập nhật"}</dd>
                    </div>
                  </div>
                  <div className="flex gap-3 py-5 sm:col-span-2">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2f6f3] text-brand-700"><CalendarDays className="h-4 w-4" aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium text-ink-muted">Tham gia từ</dt>
                      <dd className="mt-1 text-sm font-medium text-ink">{formatJoinDate(user.createdAt)}</dd>
                    </div>
                  </div>
                </dl>

                <div className="flex items-start gap-3 rounded-xl bg-[#f4f8f5] p-4 text-sm leading-5 text-[#456453]">
                  <ShieldCheck className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand-700" aria-hidden="true" />
                  <p>Thông tin này được dùng để nhận diện tài khoản và hỗ trợ quản lý đơn hàng.</p>
                </div>
              </section>



              <aside className="flex flex-col gap-5">
                <section className="rounded-[20px] border border-[#dce5de] bg-white p-5 shadow-[0_8px_24px_-20px_rgba(18,49,34,0.36)] sm:p-6" aria-labelledby="profile-links-title">
                  <h2 id="profile-links-title" className="text-base font-semibold tracking-[-0.02em] text-[#153c2a]">Lối tắt tài khoản</h2>
                  <p className="mt-1 text-sm text-ink-muted">Đi nhanh đến mục bạn cần.</p>
                  <nav className="mt-4 space-y-2" aria-label="Lối tắt tài khoản">
                    <Link href="/profile/security" className="group flex min-h-[58px] items-center gap-3 rounded-xl border border-[#e4ebe6] px-3.5 transition-colors hover:border-[#b9d9c2] hover:bg-[#f5faf6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eaf5ed] text-brand-700"><KeyRound className="h-4 w-4" aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">Đổi mật khẩu</span><span className="mt-0.5 block text-xs text-ink-muted">Đổi mật khẩu tài khoản</span></span>
                      <ChevronRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                    <Link href="/orders" className="group flex min-h-[58px] items-center gap-3 rounded-xl border border-[#e4ebe6] px-3.5 transition-colors hover:border-[#b9d9c2] hover:bg-[#f5faf6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eaf5ed] text-brand-700"><PackageCheck className="h-4 w-4" aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">Đơn hàng của tôi</span><span className="mt-0.5 block text-xs text-ink-muted">Theo dõi các đơn đã đặt</span></span>
                      <ChevronRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                    <Link href="/tickets" className="group flex min-h-[58px] items-center gap-3 rounded-xl border border-[#e4ebe6] px-3.5 transition-colors hover:border-[#b9d9c2] hover:bg-[#f5faf6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eaf5ed] text-brand-700"><TicketCheck className="h-4 w-4" aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">Hỗ trợ</span><span className="mt-0.5 block text-xs text-ink-muted">Xem ticket hỗ trợ</span></span>
                      <ChevronRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </nav>
                </section>

                <section className="rounded-[20px] bg-[#eaf3ec] p-5 sm:p-6" aria-label="Trạng thái tài khoản">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#173e2b]">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full ${user.active ? "bg-[#d2ebd9] text-brand-700" : "bg-[#f8e2df] text-danger"}`}>
                      {user.active ? <Check className="h-4 w-4" aria-hidden="true" /> : <CircleAlert className="h-4 w-4" aria-hidden="true" />}
                    </span>
                    Trạng thái tài khoản
                  </div>
                  <p className="mt-3 text-sm leading-6 text-[#496555]">
                    {user.active ? "Tài khoản của bạn đang hoạt động." : "Tài khoản hiện đang tạm khóa."}
                  </p>
                </section>
              </aside>
            </div>
              <section className="mt-2.5 rounded-[20px] border border-[#dce5de] bg-white p-5 shadow-[0_8px_24px_-20px_rgba(18,49,34,0.36)] sm:p-7" aria-labelledby="address-book-title">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e8ede9] pb-5">
                  <div><h2 id="address-book-title" className="text-lg font-semibold text-[#153c2a]">Sổ địa chỉ giao hàng</h2><p className="mt-1 text-sm text-ink-muted">Chọn thành phố, phường/xã và nhập địa chỉ cụ thể.</p></div>
                  <button type="button" onClick={() => openAddressForm()} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"><Plus className="h-4 w-4" />Thêm địa chỉ</button>
                </div>
                {addressError && <p className="mt-4 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-sm text-danger" role="alert">{addressError}</p>}
                {addressLoading ? <p className="py-6 text-sm text-ink-muted">Đang tải địa chỉ...</p> : addresses.length === 0 ? <p className="py-6 text-sm text-ink-muted">Bạn chưa lưu địa chỉ giao hàng nào.</p> : <div className="mt-5 grid gap-3">
                  {addresses.map((address) => <article key={address.id} className="rounded-xl border border-[#e2eae4] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" /><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-ink">{address.label}</h3>{address.defaultAddress && <Badge variant="success">Mặc định</Badge>}</div><p className="mt-2 text-sm font-medium text-ink">{address.recipientName} - {address.recipientPhone}</p><p className="mt-1 text-sm leading-5 text-ink-secondary">{address.streetAddress}, {address.ward}, {address.province}</p></div></div>
                      <div className="flex shrink-0 items-center gap-1"><button type="button" onClick={() => void setDefaultAddress(address.id)} disabled={address.defaultAddress} aria-label="Set as default" title="Set as default" className="rounded-lg p-2 text-brand-700 hover:bg-[#f1f7f2] disabled:opacity-40"><Star className="h-4 w-4" /></button><button type="button" onClick={() => openAddressForm(address)} aria-label="Sửa địa chỉ" title="Sửa địa chỉ" className="rounded-lg p-2 text-ink-secondary hover:bg-[#f1f7f2]"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => void removeAddress(address.id)} aria-label="Xóa địa chỉ" title="Xóa địa chỉ" className="rounded-lg p-2 text-danger hover:bg-danger-bg"><Trash2 className="h-4 w-4" /></button></div>
                    </div>
                  </article>)}
                </div>}
                {addressFormOpen && <form onSubmit={saveAddress} className="mt-5 grid gap-4 rounded-xl bg-[#f6f9f6] p-4 sm:grid-cols-2">
                  <h3 className="font-semibold text-[#153c2a] sm:col-span-2">{editingAddressId ? "Sửa địa chỉ" : "Thêm địa chỉ mới"}</h3>
                  <Input label={"T\u00ean g\u1ee3i nh\u1edb"} placeholder={"Nh\u00e0 ri\u00eang, c\u00f4ng ty..."} maxLength={50} value={addressLabel} onChange={(event) => setAddressLabel(event.target.value)} />
                  <Input label="Người nhận" required maxLength={100} value={addressRecipient} onChange={(event) => setAddressRecipient(event.target.value)} />
                  <Input label="Số điện thoại" type="tel" required maxLength={20} value={addressPhone} onChange={(event) => setAddressPhone(event.target.value)} />
                  <label className="grid gap-1.5 text-sm font-medium text-ink"><span>Th&#224;nh ph&#7889; / T&#7881;nh <span className="text-red-600">*</span></span><select required value={selectedProvinceCode} onChange={(event) => { const next = provinces.find((province) => province.code === Number(event.target.value)); setSelectedProvinceCode(Number(event.target.value)); setSelectedWardName(next?.wards[0]?.name ?? ""); }} className="min-h-10 rounded-lg border border-[#cddbd0] bg-white px-3 text-sm"><option value="" disabled>Ch&#7885;n th&#224;nh ph&#7889; / t&#7881;nh</option>{provinces.map((province) => <option key={province.code} value={province.code}>{province.name}</option>)}</select></label>
                  <label className="grid gap-1.5 text-sm font-medium text-ink"><span>Ph&#432;&#7901;ng / X&#227; <span className="text-red-600">*</span></span><select required value={selectedWardName} onChange={(event) => setSelectedWardName(event.target.value)} className="min-h-10 rounded-lg border border-[#cddbd0] bg-white px-3 text-sm">{(selectedProvince?.wards ?? []).map((ward) => <option key={ward.code} value={ward.name}>{ward.name}</option>)}</select></label>
                  <div className="sm:col-span-2"><Input label="Địa chỉ cụ thể (số nhà, tên đường)" placeholder="Ví dụ: Số 103 Nguyễn Tuân, tòa nhà..." required maxLength={255} value={addressDetail} onChange={(event) => setAddressDetail(event.target.value)} /></div>
                  <div className="flex gap-2 sm:col-span-2"><button disabled={addressSaving} className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{addressSaving ? "Đang lưu..." : "Lưu địa chỉ"}</button><button type="button" onClick={() => { setAddressFormOpen(false); setAddressError(""); }} className="rounded-lg border border-[#cddbd0] px-4 py-2 text-sm font-semibold text-ink-secondary">Hủy</button></div>
                </form>}
              </section>
          </>
        ) : (
          <section className="mx-auto max-w-xl rounded-[24px] border border-[#dce5de] bg-white px-6 py-12 text-center shadow-[0_18px_45px_-34px_rgba(18,49,34,0.4)] sm:px-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf5ed] text-brand-700">
              <UserRound className="h-7 w-7" aria-hidden="true" />
            </span>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-[#153c2a]">Hồ sơ của bạn</h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-secondary">Đăng nhập để xem thông tin tài khoản và theo dõi đơn hàng.</p>
            <Link href="/login" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-600">
              Đăng nhập
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
