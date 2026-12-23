"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, KeyRound, LockKeyhole, MailCheck } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Input } from "@/components/ui";
import { extractApiErrorMessage, forgotPasswordApi, getStoredUser, resetPasswordApi } from "@/lib/auth";

type Step = "password" | "otp";

export function PasswordChangeView() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("password");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [remainingSeconds, setRemainingSeconds] = useState(120);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setEmail(getStoredUser()?.email ?? "");
  }, []);

  useEffect(() => {
    if (step !== "otp" || remainingSeconds <= 0) return;

    const timer = window.setTimeout(() => {
      setRemainingSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [remainingSeconds, step]);

  async function continueToOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (newPassword.length < 8) {
      setFormError("Mật khẩu mới cần có ít nhất 8 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError("Mật khẩu xác nhận chưa khớp.");
      return;
    }
    setSubmitting(true);
    try {
      await forgotPasswordApi(email);
      setMessage("Nếu email tồn tại, mã OTP đã được gửi. Mã có hiệu lực trong 5 phút.");
      setRemainingSeconds(300);
      setStep("otp");
    } catch (error) {
      setFormError(extractApiErrorMessage(error, "Không gửi được mã OTP."));
    } finally {
      setSubmitting(false);
    }
  }

  function returnToPassword() {
    setMessage("");
    setFormError("");
    setStep("password");
  }

  async function confirmPasswordChange() {
    setFormError("");
    setMessage("");
    setSubmitting(true);
    try {
      await resetPasswordApi(email, otp, newPassword);
      router.replace("/");
    } catch (error) {
      setFormError(extractApiErrorMessage(error, "Mã OTP không hợp lệ hoặc đã hết hạn."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f7f4] text-ink">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-9">
        <Link href="/profile" className="inline-flex min-h-9 items-center gap-2 rounded-full px-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-white hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại hồ sơ
        </Link>

        <section className="relative isolate mt-5 overflow-hidden rounded-[24px] bg-[#103d2c] px-6 py-7 text-white shadow-[0_22px_60px_-34px_rgba(7,49,35,0.6)] sm:rounded-[28px] sm:px-9 sm:py-9">
          <div className="pointer-events-none absolute -right-10 -top-32 h-[340px] w-[340px] rounded-full border border-white/[0.09]" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-2 -top-20 h-[230px] w-[230px] rounded-full border border-white/[0.09]" aria-hidden="true" />
          <div className="relative max-w-2xl">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] text-[#b6e8c4]">
              <KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">Đổi mật khẩu</h1>
            <p className="mt-2 max-w-[55ch] text-sm leading-6 text-[#c6decf]">
              Tạo mật khẩu mới, sau đó nhập mã OTP để xác nhận thay đổi.
            </p>
          </div>
        </section>

        <div className="mx-auto mt-6 grid max-w-5xl gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6">
          <section className="rounded-[20px] border border-[#dce5de] bg-white p-5 shadow-[0_8px_24px_-20px_rgba(18,49,34,0.36)] sm:p-8" aria-labelledby="password-change-title">
            <div className="mb-7 flex items-center gap-3" aria-label="Tiến trình đổi mật khẩu">
              <div className={`flex items-center gap-2 text-sm font-semibold ${step === "password" ? "text-brand-800" : "text-brand-700"}`}>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full ${step === "password" ? "bg-brand-700 text-white" : "bg-[#e4f2e8] text-brand-700"}`}>
                  {step === "otp" ? <Check className="h-4 w-4" aria-hidden="true" /> : "1"}
                </span>
                <span className="hidden sm:inline">Mật khẩu</span>
              </div>
              <span className="h-px flex-1 bg-[#dce5de]" aria-hidden="true" />
              <div className={`flex items-center gap-2 text-sm font-semibold ${step === "otp" ? "text-brand-800" : "text-ink-muted"}`}>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full ${step === "otp" ? "bg-brand-700 text-white" : "bg-[#eef1ee] text-ink-muted"}`}>2</span>
                <span className="hidden sm:inline">Xác minh OTP</span>
              </div>
            </div>

            {step === "password" ? (
              <div>
                <div className="mb-5">
                  <h2 id="password-change-title" className="text-lg font-semibold tracking-[-0.02em] text-[#153c2a]">Tạo mật khẩu mới</h2>
                  <p className="mt-1 text-sm text-ink-muted">Mật khẩu nên có ít nhất 8 ký tự.</p>
                </div>
                <form className="max-w-xl space-y-4" onSubmit={continueToOtp}>
                  {formError && <p className="rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-sm text-danger" role="alert">{formError}</p>}
                  <Input label="Email tài khoản" name="accountEmail" type="email" value={email} readOnly required />
                  <Input label="Mật khẩu mới" name="newPassword" type="password" autoComplete="new-password" placeholder="Ít nhất 8 ký tự" required minLength={8} maxLength={100} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                  <Input label="Nhập lại mật khẩu mới" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" required minLength={8} maxLength={100} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
                  <button type="submit" className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 text-sm font-semibold text-white shadow-[0_6px_16px_-8px_rgba(15,107,74,0.6)] transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-600 sm:w-auto">
                    {submitting ? "Đang gửi mã..." : "Gửi OTP và tiếp tục"} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <div className="mb-5">
                  <h2 id="password-change-title" className="text-lg font-semibold tracking-[-0.02em] text-[#153c2a]">Nhập mã OTP</h2>
                  <p className="mt-1 max-w-lg text-sm leading-6 text-ink-muted">Nhập mã xác minh gồm 6 chữ số để xác nhận đổi mật khẩu.</p>
                </div>
                <div className="max-w-xl space-y-5">
                  {formError && <p className="rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-sm text-danger" role="alert">{formError}</p>}
                  {message && <p className="rounded-xl border border-[#d8e8dc] bg-[#f4f8f5] px-3.5 py-3 text-sm leading-5 text-[#456453]" role="status">{message}</p>}
                  <Input label="Mã OTP" name="otp" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="Nhập 6 chữ số" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} />
                  <div className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 ${remainingSeconds > 0 ? "bg-[#f2f7f3] text-[#365c44]" : "bg-[#fdf1ef] text-danger"}`} role="timer" aria-live="off">
                    <span className="text-sm font-medium">{remainingSeconds > 0 ? "Thời gian còn lại" : "Mã OTP đã hết thời gian"}</span>
                    <span className="font-mono text-sm font-bold tabular-nums">
                      {String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:{String(remainingSeconds % 60).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                    <button type="button" onClick={returnToPassword} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#cddbd0] bg-white px-4 text-sm font-semibold text-ink-secondary transition-colors hover:bg-[#f4f8f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại
                    </button>
                    <button type="button" onClick={confirmPasswordChange} disabled={otp.length !== 6 || remainingSeconds === 0 || submitting} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50">
                      {submitting ? "Đang đổi..." : "Xác nhận đổi mật khẩu"} <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          <aside className="rounded-[20px] bg-[#eaf3ec] p-5 sm:p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm">
              {step === "otp" ? <MailCheck className="h-[18px] w-[18px]" aria-hidden="true" /> : <LockKeyhole className="h-[18px] w-[18px]" aria-hidden="true" />}
            </div>
            <h2 className="mt-4 text-base font-semibold text-[#173e2b]">{step === "otp" ? "Xác nhận thay đổi" : "Bảo vệ tài khoản"}</h2>
            <p className="mt-2 text-sm leading-6 text-[#496555]">
              {step === "otp"
                ? "Mã OTP là bước xác nhận cuối cùng trước khi hoàn tất yêu cầu đổi mật khẩu."
                : "Sau khi nhập mật khẩu mới, bạn sẽ chuyển sang bước xác minh OTP."}
            </p>
            <div className="mt-5 border-t border-[#cfe0d2] pt-4">
              <Link href="/profile" className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-brand-800 underline decoration-[#9fc5a9] underline-offset-4 hover:text-brand-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                Quay lại hồ sơ <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
