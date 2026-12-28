import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { signIn } from "next-auth/react";
import PageLayout from "@/components/ui/page-layout";
import { Button } from "@/components/ui/primitives/Button";
import { Input } from "@/components/ui/primitives/Input";
import { goAfterLogin } from "@/utils/post-login-redirect";

/**
 * Second step of a sign-in for an account with two-factor on. The password (or the Google sign-in)
 * already passed; the challenge itself sits in an httpOnly cookie that only the NextAuth route can
 * read, so nothing secret is in this page or its URL.
 */
export default function TwoFactorPage() {
  const router = useRouter();
  const isArabic = router.locale === "ar";
  const t = (en: string, ar: string) => (isArabic ? ar : en);

  const [code, setCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);

  const explain = (raw: string): string => {
    if (raw.startsWith("TwoFactorInvalid")) {
      const left = raw.split(":")[1];
      const base = t("That code is not valid.", "الرمز غير صحيح.");
      return left ? `${base} ${t(`${left} attempts left.`, `المحاولات المتبقية: ${left}.`)}` : base;
    }
    if (raw === "TwoFactorThrottled") {
      return t("Too many wrong codes. Try again in a few minutes.", "عدد كبير من الرموز الخاطئة. حاول مجدداً بعد بضع دقائق.");
    }
    if (raw === "TwoFactorExpired") {
      setExpired(true);
      return t("Your sign-in expired. Please sign in again.", "انتهت صلاحية تسجيل الدخول. يرجى تسجيل الدخول من جديد.");
    }
    return t("Something went wrong. Please try again.", "حدث خطأ ما. يرجى المحاولة مرة أخرى.");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !code.trim()) return;
    setBusy(true);
    setError("");
    try {
      const result = await signIn("two-factor", {
        code: code.trim(),
        remember: remember ? "true" : "false",
        lang: router.locale === "ar" ? "ar" : "en",
        redirect: false,
      });
      if (result?.error) {
        setError(explain(result.error));
        setCode("");
        return;
      }
      await goAfterLogin(router);
    } catch {
      setError(explain("unknown"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageLayout>
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background-dark py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-6">
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-app-red mb-1 tracking-tight">
              {t("Two-factor verification", "التحقق بخطوتين")}
            </h1>
            <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300">
              {useRecovery
                ? t("Enter one of your recovery codes.", "أدخل أحد رموز الاسترداد الخاصة بك.")
                : t("Enter the 6-digit code from your authenticator app.", "أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة.")}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4" noValidate>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode={useRecovery ? "text" : "numeric"}
              autoComplete="one-time-code"
              autoFocus
              maxLength={useRecovery ? 16 : 6}
              dir="ltr"
              aria-label={useRecovery ? t("Recovery code", "رمز الاسترداد") : t("Authenticator code", "رمز المصادقة")}
              placeholder={useRecovery ? "xxxxx-xxxxx" : "123456"}
              className="text-center tracking-widest"
              disabled={expired}
            />

            {error && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400 text-center">
                {error}
              </p>
            )}

            <label className="flex min-h-[44px] items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" className="h-5 w-5 accent-app-red" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              {t("Remember this device for 30 days", "تذكّر هذا الجهاز لمدة 30 يوماً")}
            </label>

            <Button type="submit" loading={busy} size="lg" fullWidth disabled={expired}>
              {t("Verify", "تحقق")}
            </Button>
          </form>

          <div className="flex flex-col items-center gap-2 text-sm">
            <button
              type="button"
              className="min-h-[44px] text-app-red underline"
              onClick={() => {
                setUseRecovery(!useRecovery);
                setCode("");
                setError("");
              }}
            >
              {useRecovery ? t("Use my authenticator app", "استخدام تطبيق المصادقة") : t("Use a recovery code", "استخدام رمز استرداد")}
            </button>
            <p className="text-center text-gray-700 dark:text-gray-300">
              {t("Lost your phone and your recovery codes?", "فقدت هاتفك ورموز الاسترداد؟")}{" "}
              <Link href="/contact-us" className="inline-block py-2 text-app-red underline">
                {t("Contact support", "تواصل مع الدعم")}
              </Link>
            </p>
            <Link href="/auth/signin" className="inline-flex min-h-[44px] items-center text-gray-600 dark:text-gray-400 underline">
              {t("Back to sign in", "العودة إلى تسجيل الدخول")}
            </Link>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
