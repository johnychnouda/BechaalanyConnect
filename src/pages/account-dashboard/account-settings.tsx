import DashboardLayout from "@/components/ui/dashboard-layout";
import React, { useCallback, useEffect, useState } from "react";
import BackButton from "@/components/ui/back-button";
import Link from "next/link";
import { useGlobalContext } from "@/context/GlobalContext";
import { updateUserInfo, fetchCurrentUser, updateUserPassword } from "@/services/api.service";
import { useLanguage } from "@/hooks/use-language";
import { toast } from "react-toastify";
import { isStrongPassword, passwordRuleMessage } from "@/utils/password";
import { toMessage } from "@/utils/error-message";
import TwoFactorCard from "@/components/dashboard/two-factor-card";
import CustomDropdown from "@/components/ui/custom-dropdown";
import PasswordInput from "@/components/ui/password-input";
import { Button, ErrorState, FormField, Input, SkeletonRow } from "@/components/ui/primitives";
import { fieldTone } from "@/components/ui/primitives/Input";

type ProfileUser = {
  email?: string | null;
  username?: string | null;
  phone_number?: string | number | null;
  country?: string | null;
  user_types?: { id?: number } | null;
  business_name?: string | null;
  business_location?: string | null;
};

type InfoForm = ReturnType<typeof toFormData>;

const EMPTY_SECURITY = { oldPassword: "", newPassword: "", confirmPassword: "" };

/** The profile as the form holds it: all text. Used on load and after a save alike. */
const toFormData = (user: ProfileUser) => ({
  username: user.username || "",
  // The API sends the number as a JSON number.
  phone: String(user.phone_number ?? ""),
  country: user.country || "",
  userType: user.user_types?.id?.toString() || "",
  storeName: user.business_name || "",
  storeLocation: user.business_location || "",
});

/** A value the customer can see but not change here. */
function ReadOnlyField({ label, value }: { label?: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-sm font-semibold text-app-black dark:text-white">{label}</dt>
      <dd className="flex min-h-[44px] items-center break-all rounded-full border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-[#1c1c1c] px-4 py-2 text-base text-gray-700 dark:text-gray-300">
        {value}
      </dd>
    </div>
  );
}

const cardClasses = "rounded-2xl border border-gray-200 dark:border-gray-700 p-4 sm:p-6";
const cardTitleClasses = "text-[22px] font-semibold text-app-red";

export default function AccountSettings() {
  const { generalData, dashboardSettings } = useGlobalContext();
  const { locale } = useLanguage();
  const t = (en: string, ar: string) => (locale === "ar" ? ar : en);
  const countries = generalData?.countries || [];
  const userTypes = generalData?.user_types || [];
  const labels = generalData?.logging_page_settings;

  // null until the profile has loaded: a form of empty fields would read as an empty account.
  const [saved, setSaved] = useState<InfoForm | null>(null);
  const [form, setForm] = useState<InfoForm | null>(null);
  const [email, setEmail] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [infoError, setInfoError] = useState<string | null>(null);
  const [savingInfo, setSavingInfo] = useState(false);

  const applyProfile = (user: ProfileUser) => {
    const data = toFormData(user);
    setSaved(data);
    setForm(data);
    setEmail(user.email || "");
  };

  const loadProfile = useCallback(async () => {
    setLoadError(null);
    try {
      const { user } = await fetchCurrentUser(locale);
      applyProfile(user);
    } catch (error) {
      setLoadError(toMessage(error, locale));
    }
  }, [locale]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const hasChanges = Boolean(form) && JSON.stringify(form) !== JSON.stringify(saved);

  // Older accounts store the number with its country code, newer ones without it. Showing
  // the code in front of a number that already has one read "+961 9617…".
  const dialCode = (countries.find(c => c.slug === form?.country)?.code || "").replace(/\D/g, "");
  const typedPhone = (form?.phone ?? "").trim();
  const phonePrefix = !dialCode || typedPhone.startsWith("+")
    ? ""
    : typedPhone.replace(/\s/g, "").startsWith(dialCode)
    ? "+"
    : `+${dialCode}`;

  const change = (field: keyof InfoForm) => (value: string) =>
    setForm(current => (current ? { ...current, [field]: value } : current));

  const handleInfoSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form || !hasChanges || savingInfo) return;

    setInfoError(null);
    setSavingInfo(true);
    try {
      // Business fields and the user type are managed by staff only.
      await updateUserInfo(locale, {
        username: form.username,
        country: form.country,
        phone_number: form.phone,
      });
      setSaved(form);
      toast.success(t("Your details are saved.", "تم حفظ بياناتك."));
    } catch (error) {
      setInfoError(toMessage(error, locale));
      setSavingInfo(false);
      return;
    }
    // The server may store the number in another shape. The save itself already worked.
    try {
      applyProfile((await fetchCurrentUser(locale)).user);
    } catch {
      /* the form already shows what was saved */
    }
    setSavingInfo(false);
  };

  const [showSecurity, setShowSecurity] = useState(false);
  const [security, setSecurity] = useState(EMPTY_SECURITY);
  const [securityErrors, setSecurityErrors] = useState<Partial<typeof EMPTY_SECURITY> & { form?: string }>({});
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSecurityChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setSecurity(current => ({ ...current, [name]: value }));
    setSecurityErrors(current => ({ ...current, [name]: undefined, form: undefined }));
  };

  const closeSecurity = () => {
    setSecurity(EMPTY_SECURITY);
    setSecurityErrors({});
    setShowSecurity(false);
  };

  const handleSecuritySubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors: Partial<typeof EMPTY_SECURITY> = {};
    if (!security.oldPassword) errors.oldPassword = t("Enter your current password.", "أدخل كلمة المرور الحالية.");
    // The same rule as sign-up and reset; the server refuses a weaker one too.
    if (!isStrongPassword(security.newPassword)) errors.newPassword = passwordRuleMessage(locale);
    if (security.newPassword !== security.confirmPassword) {
      errors.confirmPassword = t("The passwords do not match.", "كلمتا المرور غير متطابقتين.");
    }
    setSecurityErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingPassword(true);
    try {
      await updateUserPassword(locale, {
        current_password: security.oldPassword,
        new_password: security.newPassword,
        new_password_confirmation: security.confirmPassword,
      });
      toast.success(t("Your password is changed.", "تم تغيير كلمة المرور."));
      closeSecurity();
    } catch (error) {
      // The message, never the error object: React cannot render an object and the page crashed.
      setSecurityErrors({ form: toMessage(error, locale) });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-4">
        <div className="w-fit">
          <BackButton label={generalData?.settings?.back_button_label} href="/account-dashboard" />
        </div>
        <h1 className="text-app-red font-semibold uppercase mb-4 mt-0 tracking-tight text-[22px] xs:text-[26px] sm:text-[30px] md:text-[36px] lg:text-[40px] xl:text-[42px] leading-tight text-center sm:text-start">
          {dashboardSettings?.dashboard_page_settings?.account_settings_page_title || (locale === "ar" ? "إعدادات الحساب" : "Account settings")}
        </h1>

        <div className="flex max-w-2xl flex-col gap-6">
          {loadError && !form && <ErrorState message={loadError} onRetry={loadProfile} />}

          {!loadError && !form && (
            <div className="flex flex-col gap-3" role="status" aria-label={t("Loading your details", "جارٍ تحميل بياناتك")}>
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </div>
          )}

          {form && (
            <form onSubmit={handleInfoSubmit} className={`${cardClasses} flex flex-col gap-4`}>
              <h2 className={cardTitleClasses}>{dashboardSettings?.dashboard_page_settings?.account_info_label}</h2>

              <FormField label={labels?.username_placeholder}>
                <Input
                  name="username"
                  autoComplete="username"
                  value={form.username}
                  onChange={event => change("username")(event.target.value)}
                />
              </FormField>

              <FormField label={labels?.phone_number_placeholder}>
                <div
                  dir="ltr"
                  className={`flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-app-black focus-within:ring-2 dark:text-white ${fieldTone()}`}
                >
                  <span className="select-none">{phonePrefix}</span>
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={event => change("phone")(event.target.value)}
                    className="w-full min-w-0 bg-transparent text-base outline-none focus-visible:outline-none"
                  />
                </div>
              </FormField>

              <CustomDropdown
                label={labels?.country_placeholder || t("Country", "البلد")}
                options={countries.map(country => ({ value: country.slug, label: country.title }))}
                value={form.country}
                onChange={change("country")}
                placeholder={t("Choose a country", "اختر البلد")}
              />

              {/*
                Read-only on purpose. Promoting a customer to a business type grants special
                prices, and SessionController::updateProfile ignores these fields: they must
                NOT be added to the update endpoint.
              */}
              <dl className="flex flex-col gap-4">
                <ReadOnlyField label={labels?.email_placeholder || t("Email", "البريد الإلكتروني")} value={email} />
                <ReadOnlyField
                  label={labels?.user_type_placeholder}
                  value={userTypes.find(type => type.id.toString() === form.userType)?.title || t("Standard account", "حساب عادي")}
                />
                {form.storeName && <ReadOnlyField label={labels?.store_name_placeholder} value={form.storeName} />}
                {form.storeLocation && <ReadOnlyField label={labels?.store_location_placeholder} value={form.storeLocation} />}
              </dl>

              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t("To change your email, account type or store details, ", "لتغيير البريد الإلكتروني أو نوع الحساب أو بيانات المتجر، ")}
                <Link href="/contact-us" className="font-semibold text-app-red underline">
                  {t("contact support", "تواصل مع الدعم")}
                </Link>
                .
              </p>

              {infoError && (
                <p className="text-sm font-semibold text-red-600 dark:text-red-400" role="alert">{infoError}</p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={!hasChanges} loading={savingInfo}>
                  {t("Save changes", "حفظ التغييرات")}
                </Button>
                {hasChanges && !savingInfo && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setForm(saved);
                        setInfoError(null);
                      }}
                    >
                      {t("Undo changes", "التراجع عن التغييرات")}
                    </Button>
                    <span className="text-sm text-gray-600 dark:text-gray-400" role="status">
                      {t("You have unsaved changes.", "لديك تغييرات غير محفوظة.")}
                    </span>
                  </>
                )}
              </div>
            </form>
          )}

          <section className={`${cardClasses} flex flex-col gap-4`} aria-labelledby="password-card-title">
            <h2 id="password-card-title" className={cardTitleClasses}>{t("Password", "كلمة المرور")}</h2>
            {!showSecurity ? (
              <Button variant="outline" className="w-fit" onClick={() => setShowSecurity(true)}>
                {t("Change password", "تغيير كلمة المرور")}
              </Button>
            ) : (
              <form onSubmit={handleSecuritySubmit} className="flex flex-col gap-4" noValidate>
                <FormField label={t("Current password", "كلمة المرور الحالية")} error={securityErrors.oldPassword}>
                  <PasswordInput name="oldPassword" autoFocus autoComplete="current-password" value={security.oldPassword} onChange={handleSecurityChange} />
                </FormField>
                <FormField
                  label={t("New password", "كلمة المرور الجديدة")}
                  hint={passwordRuleMessage(locale)}
                  error={securityErrors.newPassword}
                >
                  <PasswordInput name="newPassword" autoComplete="new-password" value={security.newPassword} onChange={handleSecurityChange} />
                </FormField>
                <FormField label={t("Confirm new password", "تأكيد كلمة المرور الجديدة")} error={securityErrors.confirmPassword}>
                  <PasswordInput name="confirmPassword" autoComplete="new-password" value={security.confirmPassword} onChange={handleSecurityChange} />
                </FormField>
                {securityErrors.form && (
                  <p className="text-sm font-semibold text-red-600 dark:text-red-400" role="alert">{securityErrors.form}</p>
                )}
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" loading={savingPassword}>{t("Save password", "حفظ كلمة المرور")}</Button>
                  <Button variant="outline" onClick={closeSecurity} disabled={savingPassword}>{t("Cancel", "إلغاء")}</Button>
                </div>
              </form>
            )}
          </section>

          <TwoFactorCard />
        </div>
      </div>
    </DashboardLayout>
  );
}
