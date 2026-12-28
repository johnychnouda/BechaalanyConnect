import React, { useState } from "react";
import { useRouter } from "next/router";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { useGlobalContext } from "@/context/GlobalContext";
import AuthCard, { FormMessage } from "@/components/ui/auth-card";
import PasswordInput from "@/components/ui/password-input";
import { Button, FormField } from "@/components/ui/primitives";
import api, { isApiError } from "@/utils/api";
import { toMessage } from "@/utils/error-message";
import { isStrongPassword, passwordRuleMessage } from "@/utils/password";

type ResetForm = {
  password: string;
  confirmPassword: string;
};

export default function ResetPasswordPage() {
  const router = useRouter();
  const { locale } = router;
  const { email, token } = router.query as { email?: string; token?: string };
  const { generalData } = useGlobalContext();
  const labels = generalData?.logging_page_settings;
  const t = (en: string, ar: string) => (locale === "ar" ? ar : en);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [linkDead, setLinkDead] = useState(false);

  const { register, handleSubmit, getValues, formState: { errors } } = useForm<ResetForm>();

  const onSubmit = async (data: ResetForm) => {
    const lang = locale || "en";
    setError("");
    setLoading(true);
    try {
      const res = await api.post(`/${lang}/reset-password`, {
        email: email || "", // the router has already decoded it once
        token,
        password: data.password,
        password_confirmation: data.confirmPassword,
        lang,
      });
      const notice = res?.data?.two_factor_required ? "password-reset-2fa" : "password-reset";
      // Next adds the locale prefix itself; the sign-in page shows the message.
      await router.push(`/auth/signin?notice=${notice}`);
    } catch (err) {
      if (isApiError(err) && err.code === "reset_token_invalid") {
        setLinkDead(true);
      } else {
        setError(toMessage(err, locale));
      }
    } finally {
      setLoading(false);
    }
  };

  const title = labels?.reset_password_title || t("Reset password", "إعادة تعيين كلمة المرور");

  if (linkDead) {
    return (
      <AuthCard title={title}>
        <FormMessage tone="error">
          {t(
            "This link has expired or was already used. Your password has not changed.",
            "انتهت صلاحية هذا الرابط أو تم استخدامه من قبل. لم تتغير كلمة المرور."
          )}
        </FormMessage>
        <Button href="/auth/forgot-password" size="lg" fullWidth>
          {t("Request a new link", "طلب رابط جديد")}
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={title}
      subtitle={labels?.reset_password_subtitle || t("Enter a new password for your account.", "أدخل كلمة مرور جديدة لحسابك.")}
    >
      {error && <FormMessage tone="error">{error}</FormMessage>}

      <form className="w-full flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField label={t("New password", "كلمة المرور الجديدة")} hint={passwordRuleMessage(locale)} error={errors.password?.message}>
          <PasswordInput
            autoComplete="new-password"
            {...register("password", {
              required: t("Password is required.", "كلمة المرور مطلوبة."),
              validate: value => isStrongPassword(value) || passwordRuleMessage(locale),
            })}
          />
        </FormField>

        <FormField
          label={labels?.confirm_password_placeholder || t("Confirm password", "تأكيد كلمة المرور")}
          error={errors.confirmPassword?.message}
        >
          <PasswordInput
            autoComplete="new-password"
            {...register("confirmPassword", {
              required: t("Please confirm your password.", "يرجى تأكيد كلمة المرور."),
              validate: value => value === getValues("password") || t("Passwords do not match.", "كلمتا المرور غير متطابقتين."),
            })}
          />
        </FormField>

        <Button type="submit" loading={loading} disabled={!email || !token} size="lg" fullWidth>
          {labels?.reset_password_button || t("Reset password", "إعادة تعيين كلمة المرور")}
        </Button>
      </form>

      <p className="mt-6 text-center text-app-black dark:text-white text-sm sm:text-base">
        {t("Back to", "العودة إلى")}{" "}
        <Link href="/auth/signin" className="inline-block py-2 text-app-red font-bold hover:underline">
          {labels?.login_button || t("Sign in", "تسجيل الدخول")}
        </Link>
      </p>
    </AuthCard>
  );
}
