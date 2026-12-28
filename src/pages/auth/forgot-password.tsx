import React, { useState } from "react";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { useRouter } from "next/router";
import { useGlobalContext } from "@/context/GlobalContext";
import AuthCard, { FormMessage } from "@/components/ui/auth-card";
import { Button, FormField, Input } from "@/components/ui/primitives";
import api from "@/utils/api";
import { toMessage } from "@/utils/error-message";

type ForgotForm = { email: string };

export default function ForgotPasswordPage() {
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotForm>();
  const { locale } = useRouter();
  const { generalData } = useGlobalContext();
  const labels = generalData?.logging_page_settings;
  const t = (en: string, ar: string) => (locale === "ar" ? ar : en);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const onSubmit = async ({ email }: ForgotForm) => {
    const lang = locale || "en";
    setError("");
    setSent(false);
    setLoading(true);
    try {
      await api.post(`/${lang}/forgot-password`, { email: email.trim(), lang });
      setSent(true);
    } catch (err) {
      setError(toMessage(err, locale));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title={labels?.forgot_password_title || t("Forgot password", "نسيت كلمة المرور")}
      subtitle={labels?.forgot_password_subtitle || t("Enter your email to receive a reset link.", "أدخل بريدك الإلكتروني لإرسال رابط إعادة التعيين.")}
    >
      {error && <FormMessage tone="error">{error}</FormMessage>}
      {/* The API answers the same for an unknown address, so this must not say an account exists. */}
      {sent && (
        <FormMessage tone="success">
          {t(
            "If an account uses this email, we have sent it a reset link. Check your inbox and spam folder.",
            "إذا كان هناك حساب بهذا البريد الإلكتروني، فقد أرسلنا إليه رابط إعادة التعيين. تحقق من صندوق الوارد والبريد غير المرغوب فيه."
          )}
        </FormMessage>
      )}

      <form className="w-full flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField label={labels?.email_placeholder || t("Email", "البريد الإلكتروني")} error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="username"
            {...register("email", {
              required: t("Email is required.", "البريد الإلكتروني مطلوب."),
              pattern: {
                value: /^\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*$/,
                message: t("Please enter a valid email.", "يرجى إدخال بريد إلكتروني صالح."),
              },
            })}
          />
        </FormField>

        <Button type="submit" loading={loading} size="lg" fullWidth>
          {labels?.send_reset_link_button || t("Send reset link", "إرسال رابط إعادة التعيين")}
        </Button>
      </form>

      <p className="mt-6 text-center text-app-black dark:text-white text-sm sm:text-base">
        {t("Remembered your password?", "تذكرت كلمة المرور؟")}{" "}
        <Link href="/auth/signin" className="inline-block py-2 text-app-red font-bold hover:underline">
          {labels?.login_button || t("Sign in", "تسجيل الدخول")}
        </Link>
      </p>
    </AuthCard>
  );
}
