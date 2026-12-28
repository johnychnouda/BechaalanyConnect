import React, { useState } from "react";
import { useRouter } from "next/router";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { useGlobalContext } from "@/context/GlobalContext";
import AuthCard, { FormMessage } from "@/components/ui/auth-card";
import PasswordInput from "@/components/ui/password-input";
import { Button, FormField, Input } from "@/components/ui/primitives";
import { authService } from "@/services/auth.service";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { foldDigits } from "@/utils/lebanese-phone";
import { isStrongPassword, passwordRuleMessage } from "@/utils/password";

type VerifyForm = {
  code: string;
  password: string;
  passwordConfirmation: string;
};

const toCode = (value: string) => foldDigits(value).replace(/\s/g, "");

export default function EmailVerificationPage() {
  const router = useRouter();
  const { locale } = router;
  // The router has already decoded the address once.
  const { email = "", token = "" } = router.query as { email?: string; token?: string };
  const { generalData } = useGlobalContext();
  const t = (en: string, ar: string) => (locale === "ar" ? ar : en);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);

  const { register, handleSubmit, getValues, formState: { errors } } = useForm<VerifyForm>({
    defaultValues: { code: "", password: "", passwordConfirmation: "" },
  });

  const onSubmit = async (data: VerifyForm) => {
    setError("");
    setResent(false);
    setLoading(true);
    try {
      await authService.verifyEmail(toCode(data.code), email, token, data.password);
      // Next adds the locale prefix itself; the sign-in page shows the message.
      await router.push("/auth/signin?notice=email-verified");
    } catch (err) {
      setError(getErrorMessage(err, t("Invalid or expired verification code.", "رمز التحقق غير صالح أو منتهي الصلاحية.")));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setResent(false);
    setResending(true);
    try {
      await authService.resendVerificationCode(email, locale || "en");
      setResent(true);
    } catch (err) {
      setError(getErrorMessage(err, t("Could not resend the code. Please try again.", "تعذر إعادة إرسال الرمز. حاول مرة أخرى.")));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthCard
      title={t("Verify your email", "تحقق من بريدك الإلكتروني")}
      subtitle={
        <>
          <p>
            {t(
              "Enter the 6-digit code we sent to your email, then choose your password.",
              "أدخل الرمز المكون من 6 أرقام الذي أرسلناه إلى بريدك الإلكتروني، ثم اختر كلمة المرور."
            )}
          </p>
          {email && <p dir="ltr" className="mt-1 text-sm font-semibold break-all">{email}</p>}
        </>
      }
    >
      {error && <FormMessage tone="error">{error}</FormMessage>}
      {resent && <FormMessage tone="success">{t("We sent the code again.", "أرسلنا الرمز مرة أخرى.")}</FormMessage>}

      <form className="w-full flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField label={t("Verification code", "رمز التحقق")} error={errors.code?.message}>
          <Input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            dir="ltr"
            {...register("code", {
              required: t("Verification code is required.", "رمز التحقق مطلوب."),
              validate: value => /^\d{6}$/.test(toCode(value)) || t("The code has 6 digits.", "يتكون الرمز من 6 أرقام."),
            })}
          />
        </FormField>

        {/* The link proves the inbox, not who filled in the sign-up form, so the password is set here. */}
        <FormField label={t("Choose a password", "اختر كلمة مرور")} hint={passwordRuleMessage(locale)} error={errors.password?.message}>
          <PasswordInput
            autoComplete="new-password"
            {...register("password", {
              required: t("Password is required.", "كلمة المرور مطلوبة."),
              validate: value => isStrongPassword(value) || passwordRuleMessage(locale),
            })}
          />
        </FormField>

        <FormField label={t("Confirm password", "تأكيد كلمة المرور")} error={errors.passwordConfirmation?.message}>
          <PasswordInput
            autoComplete="new-password"
            {...register("passwordConfirmation", {
              validate: value => value === getValues("password") || t("Passwords do not match.", "كلمتا المرور غير متطابقتين."),
            })}
          />
        </FormField>

        <Button type="submit" loading={loading} disabled={!email || !token} size="lg" fullWidth>
          {t("Verify", "تحقق")}
        </Button>
      </form>

      <p className="mt-4 text-center text-app-black dark:text-white text-sm sm:text-base">
        {t("Didn't receive an email?", "لم تستلم البريد الإلكتروني؟")}{" "}
        <button
          type="button"
          className="min-h-[44px] text-app-red font-bold hover:underline disabled:opacity-60"
          onClick={handleResend}
          disabled={resending || !email}
        >
          {t("Resend code", "إعادة الإرسال")}
        </button>
      </p>
      <p className="text-center text-app-black dark:text-white text-sm sm:text-base">
        {t("Back to", "العودة إلى")}{" "}
        <Link href="/auth/signin" className="inline-block py-2 text-app-red font-bold hover:underline">
          {generalData?.logging_page_settings?.login_button || t("Sign in", "تسجيل الدخول")}
        </Link>
      </p>
    </AuthCard>
  );
}
