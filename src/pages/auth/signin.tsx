import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import GoogleButton from "@/components/ui/google-button";
import Link from "next/link";
import { useForm, FieldValues } from "react-hook-form";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useRouter } from "next/router";
import { goAfterLogin } from "@/utils/post-login-redirect";
import PageLayout from "@/components/ui/page-layout";
import { useGlobalContext } from "@/context/GlobalContext";
import { Button } from "@/components/ui/primitives/Button";
import { FormField } from "@/components/ui/primitives/FormField";
import { Input } from "@/components/ui/primitives/Input";
import PasswordInput from "@/components/ui/password-input";

/** Set by the page that sent the customer here. Only these fixed codes: never text from the address. */
const NOTICES: Record<string, { en: string; ar: string }> = {
  "password-reset": {
    en: "Your password is changed. Sign in with the new one.",
    ar: "تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.",
  },
  "password-reset-2fa": {
    en: "Your password is changed. Sign in with it, then enter the code from your authenticator app.",
    ar: "تم تغيير كلمة المرور. سجّل الدخول بها ثم أدخل رمز تطبيق المصادقة.",
  },
  "email-verified": {
    en: "Your email is verified. You can sign in now.",
    ar: "تم التحقق من بريدك الإلكتروني. يمكنك تسجيل الدخول الآن.",
  },
};

export default function SigninPage() {
  const { login, loginWithGoogle, loading } = useAuth();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const router = useRouter();
  const { generalData } = useGlobalContext();
  const { locale } = useRouter();
  const isArabic = locale === "ar";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const validateEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  };

  // Sign-in only checks that a password was entered. Strength belongs where one is chosen
  // (src/utils/password.ts): an older account must still be able to sign in.
  const onSubmit = async (data: FieldValues) => {
    setError("");
    setSuccess(false);
    try {
      await login(data.email, data.password, locale);
      setSuccess(true);
      await goAfterLogin(router);
    } catch (err: Error | unknown) {
      // The account has two-factor on: the challenge is already held in a cookie.
      if (err instanceof Error && err.message === "TwoFactorRequired") {
        const callbackUrl = router.query.callbackUrl as string | undefined;
        router.push({ pathname: "/auth/two-factor", query: callbackUrl ? { callbackUrl } : {} });
        return;
      }
      setError(getErrorMessage(err, locale === "ar" ? "فشل تسجيل الدخول. يرجى المحاولة مرة أخرى." : "Login failed. Please try again."));
    }
  };

  const handleLoginWithGoogle = async () => {
    setError("");
    try {
      await loginWithGoogle();
    } catch (err: Error | unknown) {
      setError(getErrorMessage(err, locale === "ar" ? "فشل تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى." : "Google login failed. Please try again."));
    }
  };

  const notice = typeof router.query.notice === "string" && Object.hasOwn(NOTICES, router.query.notice)
    ? NOTICES[router.query.notice][isArabic ? "ar" : "en"]
    : null;

  return (
    <PageLayout>
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background-dark py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-app-red mb-1 tracking-tight">
              {generalData?.logging_page_settings.sign_in_title}
            </h1>
            <p className="text-app-black dark:text-white text-sm sm:text-base mb-4 sm:mb-6">
              {generalData?.logging_page_settings.sign_in_subtitle}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
            {error && (
              <div className="w-full mb-4 text-center text-red-600 dark:text-red-400 text-sm font-semibold" role="alert">
                {error}
              </div>
            )}
            {notice && !error && !success && (
              <div className="w-full mb-4 text-center text-green-700 dark:text-green-400 text-sm font-semibold" role="status">
                {notice}
              </div>
            )}
            {router.query.expired === "1" && !error && !success && (
              <div className="w-full mb-4 text-center text-app-black dark:text-white text-sm font-semibold" role="status">
                {locale === "ar" ? "انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى." : "Your session has expired. Please sign in again."}
              </div>
            )}
            {success && (
              <div className="w-full mb-4 text-center text-green-700 dark:text-green-400 text-sm font-semibold" role="status">
                {
                  locale === "ar" ?
                    "تم تسجيل الدخول بنجاح!"
                    :
                    "Signed in successfully!"
                }
              </div>
            )}

            <form className="w-full flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
              <FormField label={generalData?.logging_page_settings.email_placeholder || (isArabic ? "البريد الإلكتروني" : "Email")} error={errors.email?.message as string}>
                <Input
                  type="email"
                  {...register("email", {
                    required: isArabic ? "البريد الإلكتروني مطلوب." : "Email is required.",
                    validate: value =>
                      validateEmail(value) || (isArabic ? "يرجى إدخال بريد إلكتروني صالح." : "Please enter a valid email."),
                  })}
                  required
                  className="text-start"
                  autoComplete="username"
                />
              </FormField>

              <FormField label={generalData?.logging_page_settings.password_placeholder || (isArabic ? "كلمة المرور" : "Password")} error={errors.password?.message as string}>
                <PasswordInput
                  {...register("password", {
                    required: isArabic ? "كلمة المرور مطلوبة." : "Password is required.",
                  })}
                  required
                  autoComplete="current-password"
                />
              </FormField>

              <div className="w-full flex justify-end">
                <Link
                  href="/auth/forgot-password"
                  className="inline-flex min-h-[44px] items-center text-sm text-app-red hover:underline font-semibold"
                >
                  {generalData?.logging_page_settings.forget_password_label}
                </Link>
              </div>

              <Button type="submit" loading={loading} size="lg" fullWidth>
                {generalData?.logging_page_settings.login_button}
              </Button>

              <div className="relative w-full my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                    {
                      locale === "ar" ?
                        "أو المتابعة باستخدام"
                        :
                        "Or continue with"
                    }
                  </span>
                </div>
              </div>
            </form>

            <GoogleButton
              onClick={handleLoginWithGoogle}
              locale={locale}
              text={generalData?.logging_page_settings.google_button}
            />

            <div className="flex items-center justify-center gap-1 mt-6">
              <div className="text-center text-app-black dark:text-white text-sm sm:text-base">
                {
                  locale === "ar" ?
                    "ليس لديك حساب؟"
                    :
                    "Don't have an account?"
                }
              </div>
              <Link
                href="/auth/signup"
                className="text-app-red font-bold hover:underline"
              >
                {
                  locale === "ar" ?
                    "انشئ حساب"
                    :
                    "Sign up"
                }
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
