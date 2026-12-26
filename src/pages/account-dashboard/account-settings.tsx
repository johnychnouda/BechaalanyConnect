import DashboardLayout from "@/components/ui/dashboard-layout";
import React, { useState, useRef, useEffect } from "react";
import BackButton from "@/components/ui/back-button";
import { useAuth } from "@/context/AuthContext";
import { useGlobalContext } from "@/context/GlobalContext";
import { updateUserInfo, fetchCurrentUser, updateUserPassword } from "@/services/api.service";
import { useLanguage } from "@/hooks/use-language";
import { toast } from "react-toastify";
import { isStrongPassword, passwordRuleMessage } from "@/utils/password";
import { toMessage } from "@/utils/error-message";
import TwoFactorCard from "@/components/dashboard/two-factor-card";

interface DropdownOption {
  value: string;
  label: string;
}

const CustomDropdown: React.FC<{
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  /** id of the visible label that names this control. */
  labelId: string;
}> = ({ options, value, onChange, placeholder, className = "", labelId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const valueId = `${labelId}-value`;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value);

  // Was a <div onClick> trigger with <div onClick> options — mouse-only, no
  // ARIA role, no keyboard path — a third divergent implementation of the
  // same "custom select" pattern already fixed in ui/custom-dropdown.tsx and
  // the product page's amount dropdown.
  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby={`${labelId} ${valueId}`}
        className="flex flex-row items-center p-[12px_24px] gap-1 w-full border border-app-black dark:border-gray-600 rounded-[50.5px] cursor-pointer hover:border-app-red transition-colors duration-200 bg-white dark:bg-gray-800"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span id={valueId} className="flex-1 text-start font-normal text-[16px] text-app-black dark:text-white">
          {selectedOption?.label || placeholder}
        </span>
        <span className="pointer-events-none text-app-red">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d={isOpen ? "M5 13L10 8L15 13" : "M5 8L10 13L15 8"}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
      {isOpen && (
        <div role="listbox" aria-labelledby={labelId} className="absolute z-10 w-full mt-2 bg-white dark:bg-gray-800 border border-app-black dark:border-gray-600 rounded-[25px] shadow-sm max-h-60 overflow-auto">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              className={`w-full text-start px-6 py-3 cursor-pointer transition-colors duration-200 ${option.value === value
                ? "bg-app-red text-white"
                : "hover:bg-app-red hover:text-white dark:hover:bg-app-red dark:hover:text-white"
                } dark:text-white`}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
            >
              <span className="font-normal text-[16px]">
                {option.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default function AccountSettings() {

  const { isRefreshing } = useAuth();
  const { generalData, dashboardSettings } = useGlobalContext();
  const countries = generalData?.countries || [];
  const userTypes = generalData?.user_types || [];
  const { locale } = useLanguage();
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);
  const [infoError, setInfoError] = useState<string | null>(null);

  // Profile data state
  const [, setProfileData] = useState<unknown>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);


  // Form state for account info
  const [accountInfo, setAccountInfo] = useState({
    username: "",
    phone: "",
    country: "",
    userType: "",
    storeName: "",
    storeLocation: "",
  });

  // Original form values to track changes
  const [originalAccountInfo, setOriginalAccountInfo] = useState({
    username: "",
    phone: "",
    country: "",
    userType: "",
    storeName: "",
    storeLocation: "",
  });

  // Function to check if form has changes
  const hasFormChanges = () => {
    return JSON.stringify(accountInfo) !== JSON.stringify(originalAccountInfo);
  };

  // Fetch profile data directly from API on component mount
  useEffect(() => {
    const fetchProfileData = async () => {
      setIsLoadingProfile(true);
      setProfileError(null);

      try {
        const freshProfileData = await fetchCurrentUser(locale);
        setProfileData(freshProfileData);

        // Update form state with fresh data
        const formData = {
          username: freshProfileData.user.username || "",
          // The API sends the number as a JSON number.
          phone: String(freshProfileData.user.phone_number ?? ""),
          country: freshProfileData.user.country || "",
          userType: freshProfileData.user.user_types?.id?.toString() || "",
          storeName: freshProfileData.user.business_name || "",
          storeLocation: freshProfileData.user.business_location || "",
        };

        setAccountInfo(formData);
        setOriginalAccountInfo(formData); // Set original values for change tracking

      } catch {
        setProfileError(locale === 'en' ? 'Failed to load profile data. Please refresh the page.' : 'فشل تحميل بيانات الحساب. الرجاء تحديث الصفحة.');
        toast.error(locale === 'en' ? 'Failed to load profile data. Please refresh the page.' : 'فشل تحميل بيانات الحساب. الرجاء تحديث الصفحة.');
      } finally {
        setIsLoadingProfile(false);
      }
    };

    fetchProfileData();
  }, [locale]); // Only depend on locale, fetch fresh data every time

  const country = accountInfo.country as keyof typeof countries;
  // Older accounts store the number with its country code, newer ones without it. Showing
  // the code in front of a number that already has one read "+961 9617…".
  const dialCode = (countries.find(c => c.slug === country)?.code || "").replace(/\D/g, "");
  const typedPhone = accountInfo.phone.trim();
  const phonePrefix = !dialCode || typedPhone.startsWith("+")
    ? ""
    : typedPhone.replace(/\s/g, "").startsWith(dialCode)
    ? "+"
    : `+${dialCode}`;


  // Account Security state
  const [security, setSecurity] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Show/hide Account Security
  const [showSecurity, setShowSecurity] = useState(false);

  // Handlers
  const handleInfoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setAccountInfo(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleDropdownChange = (field: string, value: string) => {
    setAccountInfo(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSecurityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSecurity({ ...security, [e.target.name]: e.target.value });
  };

  const handleInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Check if there are any changes
    if (!hasFormChanges()) {
      toast.info(locale === 'en' ? 'No changes detected. Please modify the form before saving.' : 'لم يتم التعرف على أي تغييرات. الرجاء تعديل النموذج قبل الحفظ.');
      return;
    }

    // Business fields and user type are managed by the admin only and
    // cannot be changed from the profile
    const restructuredAccountInfo = {
      username: accountInfo.username,
      country: accountInfo.country,
      phone_number: accountInfo.phone.toString(),
    }
    setInfoError(null);
    try {
      await updateUserInfo(locale, restructuredAccountInfo);

      // Fetch fresh profile data from API
      const freshProfileData = await fetchCurrentUser(locale);
      setProfileData(freshProfileData);

      // Update form state with fresh data
      const updatedFormData = {
        username: freshProfileData.user.username || "",
        phone: freshProfileData.user.phone_number || "",
        country: freshProfileData.user.country || "",
        userType: freshProfileData.user.user_types?.id?.toString() || "",
        storeName: freshProfileData.user.business_name || "",
        storeLocation: freshProfileData.user.business_location || "",
      };

      setAccountInfo(updatedFormData);
      setOriginalAccountInfo(updatedFormData); // Update original values after successful save

      toast.success(locale === 'en' ? 'Account data updated successfully!' : 'تم تحديث بيانات الحساب بنجاح!');

    } catch (error) {
      console.error("Error saving account info:", error);
      setInfoError(toMessage(error, locale));
    }
  };

  async function handleSecuritySubmit(e: React.FormEvent) {
    e.preventDefault();
    setChangePasswordError(null);
    // The same rule as sign-up and reset; the server refuses a weaker one too.
    if (!isStrongPassword(security.newPassword)) {
      setChangePasswordError(passwordRuleMessage(locale));
      return;
    }
    // Save password logic
    const restructuredSecurity = {
      current_password: security.oldPassword,
      new_password: security.newPassword,
      new_password_confirmation: security.confirmPassword,
    }
    try {
      await updateUserPassword(locale, restructuredSecurity);
      toast.success(locale === 'en' ? 'Password changed!' : 'تم تغيير كلمة المرور!');
      setShowSecurity(false);

      setSecurity({ oldPassword: "", newPassword: "", confirmPassword: "" });

    } catch (error) {
      // The message, never the error object: React cannot render an object and the page crashed.
      setChangePasswordError(toMessage(error, locale));
    }

  }

  const handleDiscard = () => {
    setSecurity({ oldPassword: "", newPassword: "", confirmPassword: "" });
    setChangePasswordError(null);
    setShowSecurity(false);
  };

  const handleResetForm = () => {
    setAccountInfo({ ...originalAccountInfo });
    setInfoError(null);
    toast.info(locale === 'en' ? 'Form reset to original values' : 'تم إعادة تعيين النموذج إلى القيم الأصلية');
  };



  return (
    <DashboardLayout>
      <div className="flex flex-col gap-4">
        <div className="w-fit">
          <BackButton label={generalData?.settings?.back_button_label} href="/account-dashboard" />
        </div>
        <h1 className="text-app-red font-semibold uppercase mb-8 mt-0 tracking-tight whitespace-nowrap text-[22px] xs:text-[26px] sm:text-[30px] md:text-[36px] lg:text-[40px] xl:text-[42px] leading-tight text-center sm:text-start">
          {dashboardSettings?.dashboard_page_settings?.account_settings_page_title}
        </h1>
        <div className="flex flex-col md:flex-row gap-12">
          {/* Sidebar (left) is handled by DashboardLayout */}
          <div className="flex-1 max-w-2xl">
            {/* Account Info Form */}
            <div className="relative">
              {(isRefreshing || isLoadingProfile) && (
                <div className="absolute inset-0 bg-white/70 dark:bg-black/70 z-10 flex items-center justify-center rounded-lg">
                  <div className="flex items-center gap-3 bg-white dark:bg-[#232323] px-6 py-3 rounded-full shadow-lg border border-app-red/20">
                    <span className="text-app-red font-semibold">
                      {locale === 'ar' ? (isLoadingProfile ? 'جارٍ تحميل بيانات الحساب...' : 'جارٍ تحديث بيانات الحساب...') : isLoadingProfile ? 'Loading account data...' : 'Updating account data...'}
                    </span>
                  </div>
                </div>
              )}
              {profileError && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-center gap-2">
                    <svg className="h-5 w-5 text-red-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <span className="text-red-700 dark:text-red-400 font-medium">{profileError}</span>
                  </div>
                </div>
              )}

              <form onSubmit={handleInfoSubmit} className="mb-12">
                <div className="text-[22px] font-semibold text-app-red mb-6">{dashboardSettings?.dashboard_page_settings?.account_info_label}</div>
                <div className="mb-4">
                  <label htmlFor="account-username" className="font-semibold text-[16px] text-[#070707] dark:text-white">{generalData?.logging_page_settings?.username_placeholder}</label>
                  <div className="flex flex-row items-center p-[12px_24px] mt-2 gap-1 w-full border border-[#070707] dark:border-[#444] rounded-[50.5px] bg-white dark:bg-[#232323]">
                    <input id="account-username" name="username" value={accountInfo.username} onChange={handleInfoChange} className="w-full font-normal text-[16px] text-[#070707] dark:text-white bg-transparent border-none outline-none" />
                  </div>
                </div>
                {/* <div className="mb-4">
                <label className="font-semibold text-[16px] text-[#070707] dark:text-white">Email</label>
                <div className="flex flex-row items-center p-[12px_24px] gap-1 w-full border border-app-red dark:border-[#444] rounded-[50.5px] bg-white dark:bg-[#232323]">
                  <input name="email" value={accountInfo.email} onChange={handleInfoChange} className="w-full font-normal text-[16px] text-[#070707] dark:text-white bg-transparent border-none outline-none" type="email" />
                </div>
              </div> */}
                {/* Phone Number */}
                <div className="flex flex-col items-start gap-1 w-full mb-4">
                  <label htmlFor="account-phone" className="font-semibold text-[16px] text-[#070707] dark:text-white">{generalData?.logging_page_settings?.phone_number_placeholder}</label>
                  <div className="flex flex-row rtl:flex-row-reverse rtl:justify-end items-center p-[12px_24px] mt-2 gap-2 w-full border border-[#070707] dark:border-[#444] rounded-[50.5px] bg-white dark:bg-[#232323]">
                    <div className="font-normal text-[16px] text-[#070707] dark:text-white select-none text-start" dir="ltr">{phonePrefix}</div>
                    <div className="max-w-[calc(100%-70px)]">
                      <input
                        id="account-phone"
                        type="tel"
                        name="phone"
                        value={accountInfo.phone}
                        onChange={handleInfoChange}
                        className="w-fit font-normal text-[16px] text-[#070707] dark:text-white bg-transparent border-none outline-none text-start"
                        placeholder={generalData?.logging_page_settings?.phone_number_placeholder}
                        style={{ direction: 'ltr' }}
                      />
                    </div>
                  </div>
                </div>
                {/* Country */}
                <div className="flex flex-col items-start gap-1 w-full mb-4">
                  <span id="account-country" className="font-semibold text-[16px] text-[#070707] dark:text-white">{generalData?.logging_page_settings?.country_placeholder}</span>
                  <CustomDropdown
                    options={countries.map(country => ({
                      value: country.slug,
                      label: country.title
                    }))}
                    value={accountInfo.country}
                    onChange={(value) => handleDropdownChange('country', value)}
                    labelId="account-country"
                    className="w-full mt-2"
                  />
                </div>
                {/*
                  User Type, Store Name and Store Location are READ-ONLY.

                  They were editable inputs, but handleInfoSubmit only ever sends
                  { username, country, phone_number } — SessionController::updateProfile
                  deliberately excludes the rest, because promoting a user to a business
                  type grants special pricing and only an admin may do that. So a
                  customer could change all three, get "Account data updated
                  successfully!", and find their edits silently discarded.

                  They are shown (the values are useful) but no longer pretend to be
                  editable. They must NOT be added to the update endpoint — that would
                  be a privilege-escalation route.
                */}
                <div className="flex flex-col items-start gap-1 w-full mb-4">
                  <span className="font-semibold text-[16px] text-[#070707] dark:text-white">{generalData?.logging_page_settings?.user_type_placeholder}</span>
                  <div className="flex flex-row items-center p-[12px_24px] mt-2 gap-1 w-full border border-[#E0E0E0] dark:border-[#333] rounded-[50.5px] bg-[#F7F7F7] dark:bg-[#1c1c1c]">
                    <span className="w-full font-normal text-[16px] text-[#6B6B6B] dark:text-[#a0a0a0]">
                      {userTypes.find((t) => t.id.toString() === accountInfo.userType.toString())?.title
                        || (locale === 'ar' ? 'حساب عادي' : 'Standard account')}
                    </span>
                  </div>
                </div>
                <div className="mb-4">
                  <span className="font-semibold text-[16px] text-[#070707] dark:text-white">{generalData?.logging_page_settings?.store_name_placeholder}</span>
                  <div className="flex flex-row items-center p-[12px_24px] mt-2 gap-1 w-full border border-[#E0E0E0] dark:border-[#333] rounded-[50.5px] bg-[#F7F7F7] dark:bg-[#1c1c1c]">
                    <span className="w-full font-normal text-[16px] text-[#6B6B6B] dark:text-[#a0a0a0]">{accountInfo.storeName || '—'}</span>
                  </div>
                </div>
                <div className="mb-8">
                  <span className="font-semibold text-[16px] text-[#070707] dark:text-white">{generalData?.logging_page_settings?.store_location_placeholder}</span>
                  <div className="flex flex-row items-center p-[12px_24px] mt-2 gap-1 w-full border border-[#E0E0E0] dark:border-[#333] rounded-[50.5px] bg-[#F7F7F7] dark:bg-[#1c1c1c]">
                    <span className="w-full font-normal text-[16px] text-[#6B6B6B] dark:text-[#a0a0a0]">{accountInfo.storeLocation || '—'}</span>
                  </div>
                </div>

                <p className="text-sm text-[#6B6B6B] dark:text-[#a0a0a0] -mt-4 mb-6">
                  {locale === 'ar'
                    ? 'لتغيير نوع الحساب أو بيانات المتجر، يرجى التواصل مع الدعم.'
                    : 'To change your account type or store details, please contact support.'}
                </p>

                {infoError && (
                  <div className="text-red-600 dark:text-red-400 text-sm mb-4" role="alert">
                    {infoError}
                  </div>
                )}

                <div className="flex flex-row flex-nowrap w-full gap-4 overflow-x-auto mb-4">
                  <button
                    type="submit"
                    disabled={!hasFormChanges() || isRefreshing || isLoadingProfile}
                    className={`rounded-full py-3 font-bold text-lg transition-colors duration-200 min-[320px]:text-sm min-[320px]:px-3 min-[320px]:py-1.5 min-w-0 whitespace-nowrap ${!hasFormChanges() || isRefreshing || isLoadingProfile
                      ? 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300 cursor-not-allowed'
                      : 'bg-app-red text-white hover:bg-white hover:text-app-red hover:border hover:border-app-red'
                      }`}
                    style={{ flexShrink: 1, maxWidth: '200px' }}
                    onClick={handleInfoSubmit}
                    title={hasFormChanges() ? '' : locale === 'ar' ? 'لا توجد تغييرات للحفظ' : 'No changes to save'}
                  >
                    {isRefreshing ? locale === 'en' ? 'SAVING...' : 'جاري التحديث...' : locale === 'en' ? 'SAVE CHANGES' : 'حفظ التغييرات'}
                  </button>

                  {hasFormChanges() && (
                    <button
                      type="button"
                      onClick={handleResetForm}
                      disabled={isRefreshing || isLoadingProfile}
                      className="border-2 border-app-red text-app-red rounded-full py-3 font-bold text-lg hover:bg-app-red hover:text-white transition-colors duration-200 min-[320px]:text-sm min-[320px]:px-3 min-[320px]:py-1.5 min-w-0 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ flexShrink: 1, maxWidth: '200px' }}
                      title={locale === 'ar' ? 'إعادة القيم الأصلية' : 'Reset form to original values'}
                    >
                      {locale === 'en' ? 'RESET' : 'إعادة تعيين'}
                    </button>
                  )}
                </div>

                <div className="flex flex-row items-center justify-between gap-2 flex-nowrap w-full overflow-x-auto mb-8" style={{ minWidth: 0 }}>
                  <button
                    type="button"
                    className="bg-app-red text-white rounded-full px-6 py-2 font-bold whitespace-nowrap border border-app-red hover:bg-white hover:text-app-red hover:border-app-red transition-colors duration-200 text-base min-[320px]:text-sm min-[320px]:px-3 min-[320px]:py-1.5 min-w-0"
                    style={{ flexShrink: 1, maxWidth: '200px' }}
                    onClick={() => setShowSecurity(true)}
                  >
                    {locale === 'en' ? 'CHANGE PASSWORD' : 'تغيير كلمة المرور'}
                  </button>
                </div>

                {/* Form status indicator */}
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  {hasFormChanges() && (
                    <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
                      <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                      {locale === 'en' ? 'You have unsaved changes' : 'لديك تغييرات غير محفوظة'}
                    </div>
                  )}
                </div>

              </form>
            </div>
            {showSecurity && (
              <form onSubmit={handleSecuritySubmit} id="security-section">
                <div className="text-[22px] font-semibold text-app-red mb-6">{locale === 'en' ? 'Account Security' : 'أمان الحساب'}</div>
                <div className="mb-4">
                  <label htmlFor="old-password" className="font-semibold text-[16px] text-[#070707] dark:text-white">{locale === 'en' ? 'Old Password' : 'كلمة المرور القديمة'}</label>
                  <div className="flex flex-row items-center p-[12px_24px] gap-1 w-full border border-[#070707] dark:border-[#444] rounded-[50.5px] bg-white dark:bg-[#232323]">
                    <input id="old-password" name="oldPassword" value={security.oldPassword} onChange={handleSecurityChange} className="w-full font-normal text-[16px] text-[#070707] dark:text-white bg-transparent border-none outline-none" type="password" placeholder={locale === 'en' ? 'Old Password' : 'كلمة المرور القديمة'} />
                  </div>
                </div>
                <div className="mb-4">
                  <label htmlFor="new-password" className="font-semibold text-[16px] text-[#070707] dark:text-white">{locale === 'en' ? 'New Password' : 'كلمة المرور الجديدة'}</label>
                  <div className="flex flex-row items-center p-[12px_24px] gap-1 w-full border border-[#070707] dark:border-[#444] rounded-[50.5px] bg-white dark:bg-[#232323]">
                    <input id="new-password" name="newPassword" value={security.newPassword} onChange={handleSecurityChange} className="w-full font-normal text-[16px] text-[#070707] dark:text-white bg-transparent border-none outline-none" type="password" placeholder={locale === 'en' ? 'New Password' : 'كلمة المرور الجديدة'} />
                  </div>
                </div>
                <div className="mb-8">
                  <label htmlFor="confirm-password" className="font-semibold text-[16px] text-[#070707] dark:text-white">{locale === 'en' ? 'Confirm New Password' : 'تأكيد كلمة المرور الجديدة'}</label>
                  <div className="flex flex-row items-center p-[12px_24px] gap-1 w-full border border-[#070707] dark:border-[#444] rounded-[50.5px] bg-white dark:bg-[#232323]">
                    <input id="confirm-password" name="confirmPassword" value={security.confirmPassword} onChange={handleSecurityChange} className="w-full font-normal text-[16px] text-[#070707] dark:text-white bg-transparent border-none outline-none" type="password" placeholder={locale === 'en' ? 'Confirm New Password' : 'تأكيد كلمة المرور الجديدة'} />
                  </div>
                </div>
                {
                  changePasswordError && (
                    <div className="text-red-600 dark:text-red-400 text-sm mb-4" role="alert">
                      {changePasswordError}
                    </div>
                  )
                }
                <div className="flex flex-row flex-nowrap w-full gap-4 overflow-x-auto">
                  <button
                    type="submit"
                    className="bg-app-red text-white rounded-full py-3 font-bold text-lg border border-app-red hover:bg-white hover:text-app-red hover:border hover:border-app-red transition-colors duration-200 min-[320px]:text-sm min-[320px]:px-3 min-[320px]:py-1.5 min-w-0 whitespace-nowrap"
                    style={{ flexShrink: 1, maxWidth: '200px' }}
                  >
                    {locale === 'en' ? 'SAVE PASSWORD' : 'حفظ كلمة المرور'}
                  </button>
                  <button
                    type="button"
                    className="border-2 border-app-red text-app-red rounded-full py-3 font-bold text-lg hover:bg-app-red hover:text-white transition-colors duration-200 min-[320px]:text-sm min-[320px]:px-3 min-[320px]:py-1.5 min-w-0 whitespace-nowrap"
                    style={{ flexShrink: 1, maxWidth: '200px' }}
                    onClick={handleDiscard}
                  >
                    {locale === 'en' ? 'DISCARD CHANGES' : 'تجاهل التغييرات'}
                  </button>
                </div>
              </form>
            )}
            <TwoFactorCard />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
} 