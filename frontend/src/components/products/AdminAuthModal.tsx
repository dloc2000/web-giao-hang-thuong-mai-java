"use client";

import { useState } from "react";
import { KeyRound, ShieldCheck, Sparkles, X } from "lucide-react";
import { loginAdmin, type StoredSession } from "@/lib/auth";
import { extractErrorMessage } from "@/lib/format";

interface AdminAuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (session: StoredSession) => void;
}

export function AdminAuthModal({ open, onClose, onSuccess }: AdminAuthModalProps) {
  const [email, setEmail] = useState("admin@giaohang.vn");
  const [password, setPassword] = useState("Admin@123");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const session = await loginAdmin(email, password);
      if (session.user.role !== "ADMIN") {
        setError("Tài khoản này không có quyền ADMIN để chỉnh sửa sản phẩm.");
        return;
      }
      onSuccess(session);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, "Đăng nhập thất bại. Kiểm tra lại email và mật khẩu."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Xác thực Quản trị viên</h2>
              <p className="text-xs text-slate-500">Đăng nhập để tạo, sửa, xóa sản phẩm và tồn kho</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-800">
            <span className="flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              Tài khoản Dev Seed: admin@giaohang.vn
            </span>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@giaohang.vn");
                setPassword("Admin@123");
              }}
              className="font-semibold text-indigo-700 underline-offset-2 hover:underline"
            >
              Điền nhanh
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Email quản trị</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@giaohang.vn"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {submitting ? "Đang xác thực..." : "Đăng nhập Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}
