import AuthCard from "@/components/ui/auth-card";
import { Button } from "@/components/ui/primitives/Button";
import { useRouter } from "next/router";
import React from "react";

/**
 * NextAuth error page.
 *
 * `pages.error` in [...nextauth].ts has always pointed here, but the route did not
 * exist — so every failed sign-in (a cancelled Google consent screen, an expired
 * OAuth state, a rejected ID token) landed the user on a 404 with no explanation
 * and no way back.
 *
 * NextAuth passes the reason as ?error=. The messages below deliberately stay
 * non-specific about *why* an account could not be signed in, so this page cannot
 * be used to probe which accounts exist.
 */
export default function AuthError() {
  const router = useRouter();
  const isArabic = router.locale === "ar";
  const error = typeof router.query.error === "string" ? router.query.error : "";

  const messages: Record<string, { en: string; ar: string }> = {
    GoogleSignInFailed: {
      en: "We couldn't verify your Google sign-in. Please try again, or sign in with your email and password.",
      ar: "تعذر التحقق من تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى أو تسجيل الدخول بالبريد الإلكتروني وكلمة المرور.",
    },
    OAuthAccountNotLinked: {
      en: "An account with this email already exists. Sign in with your email and password instead.",
      ar: "يوجد حساب بهذا البريد الإلكتروني بالفعل. يرجى تسجيل الدخول بالبريد الإلكتروني وكلمة المرور.",
    },
    AccessDenied: {
      en: "Sign-in was cancelled or access was denied.",
      ar: "تم إلغاء تسجيل الدخول أو تم رفض الوصول.",
    },
    TwoFactorExpired: {
      en: "Your sign-in expired. Please sign in again.",
      ar: "انتهت صلاحية تسجيل الدخول. يرجى تسجيل الدخول من جديد.",
    },
    Configuration: {
      en: "Sign-in is temporarily unavailable. Please try again shortly.",
      ar: "تسجيل الدخول غير متاح مؤقتاً. يرجى المحاولة بعد قليل.",
    },
  };

  const fallback = {
    en: "Something went wrong while signing you in. Please try again.",
    ar: "حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.",
  };

  const message = (messages[error] ?? fallback)[isArabic ? "ar" : "en"];

  return (
    <AuthCard title={isArabic ? "تعذر تسجيل الدخول" : "Sign-in failed"}>
      <p className="mb-6 text-center text-gray-700 dark:text-gray-200">{message}</p>
      <div className="flex flex-col gap-3">
        <Button href="/auth/signin" size="lg" fullWidth>{isArabic ? "العودة إلى تسجيل الدخول" : "Back to sign in"}</Button>
        <Button href="/" variant="ghost" size="lg" fullWidth>{isArabic ? "الصفحة الرئيسية" : "Go to the homepage"}</Button>
      </div>
    </AuthCard>
  );
}
