import React, { useState } from "react";
import CustomDropdown from "@/components/ui/custom-dropdown";
import GoogleButton from "@/components/ui/google-button";
import VerifyEmailModal from "@/components/ui/verify-email-modal";
import { useRouter } from "next/router";
import { useAuth } from "@/context/AuthContext";
import { Controller, useForm, FieldValues } from "react-hook-form";
import { authService } from "@/services/auth.service";
import { useGlobalContext } from "@/context/GlobalContext";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { foldDigits } from "@/utils/lebanese-phone";
import Link from "next/link";
import PageLayout from "@/components/ui/page-layout";
import { Button } from "@/components/ui/primitives/Button";
import { FormField } from "@/components/ui/primitives/FormField";
import { Input, fieldTone } from "@/components/ui/primitives/Input";
import PasswordInput from "@/components/ui/password-input";
import { isStrongPassword, passwordRuleMessage } from "@/utils/password";

export default function SignupPage() {
  const router = useRouter();
  const isArabic = router.locale === "ar";
  const t = (en: string, ar: string) => (isArabic ? ar : en);
  const { login, loginWithGoogle } = useAuth();
  const [error, setError] = useState("");
  const [showVerify, setShowVerify] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState("");
  const [verifyToken, setVerifyToken] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const { generalData } = useGlobalContext();
  const countries = generalData?.countries || [];
  const { locale } = useRouter();

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    formState: { errors },
  } = useForm();

  const country = watch("country") as keyof typeof countries;
  const phonePrefix = countries.find(c => c.slug === country)?.code || "";

  const validatePhone = (phone: string) => {
    const countryFormat = countries.find(c => c.slug === country);
    if (!countryFormat) return false;
    const digits = foldDigits(phone).replace(/\D/g, "");
    if (countryFormat.code === "+961") {
      return digits.length === 7 || digits.length === 8;
    }
    if (["+963", "+971", "+962", "+966", "+20"].includes(countryFormat.code)) {
      return digits.length >= 8 && digits.length <= 10;
    }
    return digits.length >= 7;
  };

  const onSubmit = async (data: FieldValues) => {
    setError("");
    setSuccess("");
    setSubmitLoading(true);
    const phone = phonePrefix + foldDigits(data.phone);
    try {
      const response = await authService.register({
        email: data.email,
        phone: phone,
        username: data.username,
        country: data.country,
        password: data.password,
        confirmPassword: data.confirmPassword,
        lang: router.locale || 'en'
      });
      setShowVerify(true);
      setVerifyEmail(data.email);
      setVerifyToken(response.verification_token || "");
      setRegPassword(data.password);
      reset();
    } catch (err) {
      setError(getErrorMessage(err, t("We could not create your account. Please try again.", "تعذر إنشاء حسابك. يرجى المحاولة مرة أخرى.")));
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleVerify = async (code: string) => {
    setVerifyLoading(true);
    setVerifyError("");
    try {
      await authService.verifyEmail(code, verifyEmail, verifyToken);
      setShowVerify(false);
      if (regPassword) {
        try {
          await login(verifyEmail, regPassword);
          setSuccess(locale === "ar" ? "تم التحقق من البريد الإلكتروني وتم تسجيل الدخول بنجاح!" : "Account verified and logged in successfully!");
          // New users must complete identity verification before using the platform
          router.push("/account-verification");
        } catch (loginErr) {
          console.error("Auto-login failed:", loginErr);
          setSuccess(locale === "ar" ? "تم التحقق من البريد الإلكتروني بنجاح! يرجى تسجيل الدخول." : "Account verified successfully! Please log in.");
          router.push("/auth/signin?notice=email-verified");
        }
      }
    } catch (err) {
      setVerifyLoading(false);
      setVerifyError(getErrorMessage(err, t("Invalid verification code. Please try again.", "رمز التحقق غير صحيح. يرجى المحاولة مرة أخرى.")));
      return;
    }
    setVerifyLoading(false);
  };

  const handleGoogleSignup = async () => {
    setError("");
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(getErrorMessage(err, t("Google sign-up failed. Please try again.", "فشل التسجيل عبر Google. يرجى المحاولة مرة أخرى.")));
    }
  };

  const ResendCode = async () => {
    try {
      await authService.resendVerificationCode(verifyEmail, router.locale || 'en');
      setVerifyError("");
      setSuccess(locale === "ar" ? "تم إعادة إرسال رمز التحقق بنجاح." : "Verification code resent successfully.");
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      setVerifyError(getErrorMessage(err, t("Could not resend the code. Please try again.", "تعذر إعادة إرسال الرمز. يرجى المحاولة مرة أخرى.")));
      setSuccess("");
    }
  };

  return (
    <>
      <PageLayout>
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background-dark py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-8">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-app-red mb-1 tracking-tight">
                {generalData?.logging_page_settings.sign_up_title}
              </h1>
              <p className="text-app-black dark:text-white text-sm sm:text-base mb-4 sm:mb-6">
                {generalData?.logging_page_settings.sign_up_subtitle}
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
              {error && (
                <div className="w-full mb-4 text-center text-red-600 dark:text-red-400 text-sm font-semibold" role="alert">
                  {error}
                </div>
              )}
              {success && (
                <div className="w-full mb-4 text-center text-green-700 dark:text-green-400 text-sm font-semibold" role="status">
                  {success}
                </div>
              )}

              <form
                className="w-full flex flex-col gap-4"
                onSubmit={handleSubmit(onSubmit)}
                noValidate
              >
                <FormField
                  label={generalData?.logging_page_settings.username_placeholder || (isArabic ? "اسم المستخدم" : "Username")}
                  error={errors.username?.message as string}
                >
                  <Input
                    type="text"
                    autoComplete="username"
                    {...register("username", { required: t("Username is required.", "اسم المستخدم مطلوب.") })}
                    className="text-start"
                  />
                </FormField>

                <Controller
                  name="country"
                  control={control}
                  defaultValue=""
                  rules={{ required: t("Country is required.", "البلد مطلوب.") }}
                  render={({ field }) => (
                    <CustomDropdown
                      ref={field.ref}
                      label={generalData?.logging_page_settings.country_placeholder || t("Country", "البلد")}
                      placeholder={t("Choose a country", "اختر البلد")}
                      options={countries.map(c => ({ value: c.slug, label: c.title }))}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.country?.message as string}
                    />
                  )}
                />

                <FormField
                  label={generalData?.logging_page_settings.phone_number_placeholder || (isArabic ? "رقم الهاتف" : "Phone Number")}
                  error={errors.phone?.message as string}
                >
                  <div className={`flex rtl:flex-row-reverse items-center min-h-[44px] border rounded-full px-4 py-2 bg-transparent focus-within:ring-2 ${fieldTone(Boolean(errors.phone))}`}>
                    <div className="flex rtl:flex-row-reverse items-center mr-2 rtl:ml-2 rtl:mr-0">
                      <span className="text-app-red text-base rtl:text-left" dir="ltr">
                        {phonePrefix || "+"}
                      </span>
                    </div>
                    <input
                      type="tel"
                      autoComplete="tel-national"
                      {...register("phone", {
                        required: t("Phone number is required.", "رقم الهاتف مطلوب."),
                        validate: (val: string) => {
                          if (!country) return t("Choose your country first.", "اختر البلد أولاً.");
                          const name = countries.find(c => c.slug === country)?.title;
                          return validatePhone(val) || t(`Please enter a valid phone number for ${name}.`, `يرجى إدخال رقم هاتف صالح في ${name}.`);
                        },
                      })}
                      className="w-full outline-none focus-visible:outline-none text-base text-app-black dark:text-white bg-transparent text-start"
                    />
                  </div>
                </FormField>

                <FormField
                  label={generalData?.logging_page_settings.email_placeholder || (isArabic ? "البريد الإلكتروني" : "Email")}
                  error={errors.email?.message as string}
                >
                  <Input
                    type="email"
                    autoComplete="email"
                    {...register("email", {
                      required: t("Email is required.", "البريد الإلكتروني مطلوب."),
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: locale === "ar" ? "يرجى إدخال عنوان بريد إلكتروني صالح (مثال: user@example.com)." : "Please enter a valid email address (e.g. user@example.com).",
                      },
                    })}
                    className="text-start"
                  />
                </FormField>

                <FormField
                  label={generalData?.logging_page_settings.password_placeholder || t("Password", "كلمة المرور")}
                  hint={passwordRuleMessage(locale)}
                  error={errors.password?.message as string}
                >
                  <PasswordInput
                    autoComplete="new-password"
                    {...register("password", {
                      required: t("Password is required.", "كلمة المرور مطلوبة."),
                      validate: (val: string) => isStrongPassword(val) || passwordRuleMessage(locale),
                    })}
                  />
                </FormField>

                <FormField
                  label={generalData?.logging_page_settings.confirm_password_placeholder || t("Confirm password", "تأكيد كلمة المرور")}
                  error={errors.confirmPassword?.message as string}
                >
                  <PasswordInput
                    autoComplete="new-password"
                    {...register("confirmPassword", {
                      required: t("Please confirm your password.", "يرجى تأكيد كلمة المرور."),
                      validate: (val: string) => val === watch("password") || t("Passwords do not match.", "كلمتا المرور غير متطابقتين."),
                    })}
                  />
                </FormField>

                <Button type="submit" loading={submitLoading} size="lg" fullWidth className="mt-4">
                  {generalData?.logging_page_settings.sign_up_button || t("Create account", "إنشاء حساب")}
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

              <GoogleButton text={generalData?.logging_page_settings.google_button || t("Sign up with Google", "التسجيل عبر Google")} onClick={handleGoogleSignup} locale={locale} />

              <div className="flex items-center justify-center gap-1 mt-6">
                <div className="text-center text-app-black dark:text-white text-sm sm:text-base">
                  {
                    locale === "ar" ?
                      "لديك حساب؟"
                      :
                      "Already have an account?"
                  }
                </div>
                <Link
                  href="/auth/signin"
                  className="text-app-red font-bold hover:underline"
                >
                  {
                    locale === "ar" ?
                      "تسجيل الدخول"
                      :
                      "Sign in"
                  }
                </Link>
              </div>
            </div>
          </div>
        </div>
      </PageLayout>

      <VerifyEmailModal
        isOpen={showVerify}
        onClose={() => setShowVerify(false)}
        onVerify={handleVerify}
        loading={verifyLoading}
        error={verifyError}
        success={success}
        onResend={ResendCode}
        locale={locale}
        disableBackdropClose
      />
    </>
  );
}
