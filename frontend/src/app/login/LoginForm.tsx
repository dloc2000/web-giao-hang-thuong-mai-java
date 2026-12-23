"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  MapPin,
  PackageCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { Alert, Button, Input } from "@/components/ui";
import { extractApiErrorMessage, forgotPasswordApi, loginApi, registerApi, resetPasswordApi, saveAuthSession } from "@/lib/auth";

type AuthMode = "login" | "register";

export default function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [forgotStep, setForgotStep] = useState<"email" | "reset" | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otpSeconds, setOtpSeconds] = useState(300);

  useEffect(() => {
    if (forgotStep !== "reset" || otpSeconds <= 0) return;
    const timer = window.setTimeout(() => setOtpSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [forgotStep, otpSeconds]);

  function chooseMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError(null);
    setNotice(null);
    setForgotStep(null);
    setPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (mode === "register" && password !== confirmPassword) {
      setError("Mật khẩu xác nhận chưa khớp.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "register") {
        const response = await registerApi({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
        });
        if (!response.data) throw new Error("Chưa thể tạo tài khoản. Vui lòng thử lại.");
        setMode("login");
        setPassword("");
        setConfirmPassword("");
        setNotice("Tạo tài khoản thành công. Đăng nhập để tiếp tục mua sắm.");
      } else {
        const response = await loginApi(email.trim(), password);
        if (!response.data?.user) throw new Error("Chưa thể tải thông tin tài khoản.");
        saveAuthSession(response.data);
        router.push("/");
      }
    } catch (requestError) {
      setError(
        extractApiErrorMessage(
          requestError,
          mode === "login" ? "Email hoặc mật khẩu không đúng." : "Không thể tạo tài khoản."
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (forgotStep === "email") {
        await forgotPasswordApi(email.trim());
        setForgotStep("reset");
        setOtpSeconds(300);
        setNotice("Email tồn tại, mã xác minh sẽ được gửi. Mã có hiệu lực trong 5 phút.");
      } else {
        await resetPasswordApi(email.trim(), otpCode.trim(), newPassword);
        setForgotStep(null);
        setMode("login");
        setPassword("");
        setOtpCode("");
        setNewPassword("");
        setNotice("Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.");
      }
    } catch (requestError) {
      setError(extractApiErrorMessage(requestError, "Không thể xử lý yêu cầu. Vui lòng thử lại."));
    } finally {
      setSubmitting(false);
    }
  }

  async function resendForgotOtp() {
    setSubmitting(true);
    setError(null);
    try {
      await forgotPasswordApi(email.trim());
      setOtpCode("");
      setOtpSeconds(300);
      setNotice("Mã OTP mới đã được gửi. Mã có hiệu lực trong 5 phút.");
    } catch (requestError) {
      setError(extractApiErrorMessage(requestError, "Không thể gửi lại mã OTP."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8f4] text-ink">
      <header className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="GiaoHang.vn, về cửa hàng">
          <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-brand-700 text-white shadow-sm">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-[17px] font-extrabold tracking-[-0.03em] text-[#17352a]">
            GiaoHang<span className="text-brand-600">.vn</span>
          </span>
        </Link>
        <Link
          href="/"
          className="group inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink-secondary transition-colors hover:bg-white hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Về cửa hàng</span>
          <span className="sm:hidden">Mua sắm</span>
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </header>

      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-10 pt-4 sm:px-8 sm:pb-14 lg:min-h-[calc(100vh-76px)] lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-10">
        <section className="mx-auto w-full max-w-[440px] lg:mx-0" aria-labelledby="auth-title">
          <div className="mb-6 flex w-fit items-center gap-2 rounded-full border border-[#dce8de] bg-white px-3.5 py-2 text-xs font-semibold text-brand-800 shadow-[0_2px_8px_rgba(23,53,42,0.04)]">
            <PackageCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Tài khoản GiaoHang.vn
          </div>
          <h1 id="auth-title" className="text-[2rem] font-bold leading-[1.12] tracking-[-0.035em] text-[#17352a] sm:text-[2.5rem]">
            {forgotStep ? "Đặt lại mật khẩu." : mode === "login" ? "Mừng bạn quay lại." : "Bắt đầu mua sắm."}
          </h1>
          <p className="mt-3 max-w-[38ch] text-[15px] leading-6 text-ink-secondary">
            {forgotStep ? "Nhập email đã đăng ký, mã xác minh và mật khẩu mới để khôi phục tài khoản." : mode === "login"
              ? "Đăng nhập để xem đơn hàng và tiếp tục hành trình mua sắm."
              : "Tạo tài khoản để lưu thông tin và theo dõi đơn giao của bạn."}
          </p>

          <div className="mt-8 grid grid-cols-2 rounded-xl bg-[#e9eee9] p-1" role="tablist" aria-label="Chọn cách sử dụng tài khoản">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => chooseMode("login")}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${mode === "login" ? "bg-white text-brand-800 shadow-[0_2px_8px_rgba(23,53,42,0.08)]" : "text-ink-muted hover:text-ink"}`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              onClick={() => chooseMode("register")}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${mode === "register" ? "bg-white text-brand-800 shadow-[0_2px_8px_rgba(23,53,42,0.08)]" : "text-ink-muted hover:text-ink"}`}
            >
              Tạo tài khoản
            </button>
          </div>

          {forgotStep ? <form className="mt-6 space-y-4" onSubmit={handleForgotSubmit}>
            {error && <Alert variant="danger" title="Chưa thể đặt lại mật khẩu">{error}</Alert>}
            {notice && <Alert variant="info" title="Kiểm tra email">{notice}</Alert>}
            <Input label="Email" name="forgotEmail" type="email" autoComplete="email" required maxLength={150} value={email} onChange={(event) => setEmail(event.target.value)} />
            {forgotStep === "reset" && <>
              <Input label="Mã OTP" name="otp" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} value={otpCode} onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
              <div className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-sm ${otpSeconds > 0 ? "bg-[#f2f7f3] text-[#365c44]" : "bg-[#fdf1ef] text-danger"}`} role="timer" aria-live="off">
                <span>{otpSeconds > 0 ? "OTP còn hiệu lực" : "OTP đã hết hạn"}</span>
                <span className="font-mono font-bold tabular-nums">{String(Math.floor(otpSeconds / 60)).padStart(2, "0")}:{String(otpSeconds % 60).padStart(2, "0")}</span>
              </div>
              <Input label="Mật khẩu mới" name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={100} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
            </>}
            <Button type="submit" size="lg" className="h-12 w-full rounded-lg font-semibold" loading={submitting} disabled={forgotStep === "reset" && otpSeconds === 0}>{forgotStep === "email" ? "Gửi mã OTP" : "Đặt lại mật khẩu"}</Button>
            {forgotStep === "reset" && otpSeconds === 0 && <button type="button" onClick={resendForgotOtp} disabled={submitting} className="w-full py-2 text-sm font-semibold text-brand-700 disabled:opacity-50">Gửi lại mã OTP</button>}
            <button type="button" onClick={() => { setForgotStep(null); setError(null); setNotice(null); }} className="w-full py-2 text-sm font-semibold text-brand-700">Quay lại đăng nhập</button>
          </form> : <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {error && <Alert variant="danger" title={mode === "login" ? "Đăng nhập chưa thành công" : "Chưa thể tạo tài khoản"}>{error}</Alert>}
            {notice && <Alert variant="info" title="Tài khoản đã sẵn sàng">{notice}</Alert>}
            {mode === "register" && (
              <>
                <Input label="Họ và tên" name="fullName" autoComplete="name" placeholder="Tên của bạn" required maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} />
                <Input label="Số điện thoại" name="phone" type="tel" autoComplete="tel" placeholder="Không bắt buộc" maxLength={20} value={phone} onChange={(event) => setPhone(event.target.value)} />
              </>
            )}
            <Input label="Email" name="email" type="email" autoComplete="email" autoCapitalize="none" placeholder="ban@example.com" required maxLength={150} value={email} onChange={(event) => setEmail(event.target.value)} />
            <div>
              <Input label="Mật khẩu" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Ít nhất 8 ký tự" required minLength={8} maxLength={100} value={password} onChange={(event) => setPassword(event.target.value)} />
              {mode === "login" && (
                <button type="button" onClick={() => { setForgotStep("email"); setError(null); setNotice(null); }} className="mt-2 min-h-8 text-xs font-semibold text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                  Quên mật khẩu?
                </button>
              )}
            </div>
            {mode === "register" && <Input label="Nhập lại mật khẩu" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Nhập lại mật khẩu" required minLength={8} maxLength={100} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />}
            <Button type="submit" size="lg" className="mt-2 h-12 w-full rounded-lg font-semibold shadow-[0_5px_14px_rgba(15,107,74,0.16)]" loading={submitting}>
              {mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          </form>}

          <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs leading-5 text-ink-muted">
            <Check className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            Thông tin của bạn được dùng để quản lý đơn hàng.
          </p>
        </section>

        <aside className="relative hidden min-h-[560px] overflow-hidden rounded-[28px] bg-[#103d2c] text-white lg:flex lg:flex-col lg:justify-between" aria-label="Theo dõi đơn hàng giao đến nhà">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div className="absolute -right-28 -top-32 h-[440px] w-[440px] rounded-full border border-white/[0.08]" />
            <div className="absolute -right-12 -top-16 h-[310px] w-[310px] rounded-full border border-white/[0.08]" />
            <div className="absolute -bottom-56 -left-36 h-[460px] w-[460px] rounded-full border border-white/[0.08]" />
            <svg className="absolute inset-0 h-full w-full opacity-50" viewBox="0 0 720 640" preserveAspectRatio="xMidYMid slice" fill="none">
              <path d="M-50 210C95 165 128 330 264 286s161-156 295-93 125 130 226 84" stroke="#71bd91" strokeWidth="2" strokeDasharray="4 10" />
              <path d="M113 680c24-130 73-221 196-246 117-24 145-111 120-213-22-91 49-174 145-249" stroke="#71bd91" strokeWidth="2" strokeDasharray="4 10" />
              <circle cx="264" cy="286" r="5" fill="#a5d8b7" /><circle cx="559" cy="193" r="5" fill="#a5d8b7" /><circle cx="429" cy="221" r="5" fill="#a5d8b7" />
            </svg>
          </div>

          <div className="relative z-10 flex items-start justify-between p-9 xl:p-11">
            <div className="max-w-sm">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a5d8b7]">Từ cửa hàng đến tận nhà</p>
              <h2 className="mt-4 text-[2rem] font-semibold leading-[1.15] tracking-[-0.025em] xl:text-[2.25rem]">Món bạn chọn,<br />chúng tôi giao.</h2>
              <p className="mt-4 max-w-[31ch] text-sm leading-6 text-[#c7dfcf]">Tất cả thông tin đơn hàng được gom về một nơi để bạn tiện theo dõi.</p>
            </div>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#b7e1c5]">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="relative z-10 flex flex-1 items-center justify-center px-10">
            <div className="relative w-full max-w-[430px]">
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 430 220" aria-hidden="true">
                <path d="M54 168C127 168 122 66 211 66s80 100 164 100" fill="none" stroke="#a5d8b7" strokeWidth="2" strokeDasharray="4 7" strokeLinecap="round" />
                <circle cx="54" cy="168" r="5" fill="#c8e9d2" /><circle cx="211" cy="66" r="5" fill="#c8e9d2" /><circle cx="375" cy="166" r="5" fill="#c8e9d2" />
              </svg>
              <div className="relative flex h-[220px] items-center justify-between">
                <div className="mb-1 flex flex-col items-center gap-2.5 text-[11px] font-semibold text-[#e4f1e7]"><span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#1b503a] text-[#c8e9d2]"><ShoppingBag className="h-5 w-5" aria-hidden="true" /></span>Đặt hàng</div>
                <div className="-mt-24 flex flex-col items-center gap-2.5 text-[11px] font-semibold text-[#e4f1e7]"><span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#1b503a] text-[#c8e9d2]"><PackageCheck className="h-5 w-5" aria-hidden="true" /></span>Chuẩn bị</div>
                <div className="mb-1 flex flex-col items-center gap-2.5 text-[11px] font-semibold text-[#e4f1e7]"><span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#1b503a] text-[#c8e9d2]"><MapPin className="h-5 w-5" aria-hidden="true" /></span>Giao tận nơi</div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mx-9 mb-9 flex items-center justify-between border-t border-white/15 pt-5 text-xs font-medium text-[#c7dfcf] xl:mx-11 xl:mb-11">
            <span className="flex items-center gap-2"><Clock3 className="h-4 w-4" aria-hidden="true" /> Cập nhật hành trình đơn</span>
            <span className="text-white/80">GiaoHang.vn</span>
          </div>
        </aside>
      </div>
    </main>
  );
}
