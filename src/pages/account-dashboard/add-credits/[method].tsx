import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { CheckIcon, ClipboardDocumentIcon, PaperClipIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import DashboardLayout from "@/components/ui/dashboard-layout";
import BackButton from "@/components/ui/back-button";
import { Button } from "@/components/ui/primitives/Button";
import { ErrorState } from "@/components/ui/primitives/ErrorState";
import { FormField } from "@/components/ui/primitives/FormField";
import { Input } from "@/components/ui/primitives/Input";
import { SkeletonRow } from "@/components/ui/primitives/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useGlobalContext } from "@/context/GlobalContext";
import { useLanguage } from "@/hooks/use-language";
import { fetchSingleCreditType, submitCreditRequest } from "@/services/api.service";
import { useCreditOperations } from "@/services/credits.service";
import { CreditsType } from "@/types/CreeditsDataTyype";
import { parseDollars } from "@/utils/amount-input";
import { toMessage } from "@/utils/error-message";
import { formatPrice } from "@/utils/money";

/** The API's own rules for `receipt_image`, checked here so the answer comes before the upload. */
const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
const MIN_AMOUNT = 1;

type Errors = { amount?: string; receipt?: string; form?: string };

export default function AddCreditMethod() {
  const router = useRouter();
  const { user, isApproved } = useAuth();
  const { addPendingRequest } = useCreditOperations();
  const { dashboardSettings, generalData } = useGlobalContext();
  const { locale } = useLanguage();
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const method = typeof router.query.method === 'string' ? router.query.method : '';

  const [creditType, setCreditType] = useState<CreditsType>();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  const [amountInput, setAmountInput] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentAmount, setSentAmount] = useState<number | null>(null);
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null);
  const receiptRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!method) return;
    let current = true;
    setIsLoading(true);
    setLoadError(null);
    fetchSingleCreditType(locale, method)
      .then((response) => current && setCreditType(response.credit_type))
      .catch((err) => current && setLoadError(toMessage(err, locale)))
      .finally(() => current && setIsLoading(false));
    return () => {
      current = false;
    };
  }, [locale, method, attempt]);

  // The form is replaced by the confirmation, so the focus goes there with it.
  useEffect(() => {
    if (sentAmount !== null) sentRef.current?.focus();
  }, [sentAmount]);

  const header = (
    <div className="flex flex-col gap-4">
      <div className="w-fit">
        <BackButton href="/account-dashboard/add-credits" label={generalData?.settings?.back_button_label} />
      </div>
      <h1 className="text-app-red text-[clamp(24px,5vw,36px)] font-semibold leading-tight uppercase tracking-tight">
        {dashboardSettings?.dashboard_page_settings?.add_credits_page_title || (locale === "ar" ? "إضافة رصيد" : "Add credits")}
        {creditType && <>: <bdi>{creditType.title}</bdi></>}
      </h1>
    </div>
  );

  if (isLoading) {
    return (
      <DashboardLayout>
        {header}
        <div role="status" aria-label={t('Loading', 'جارٍ التحميل')} className="flex w-full max-w-[578px] flex-col gap-4">
          <SkeletonRow withIcon={false} />
          <SkeletonRow withIcon={false} />
        </div>
      </DashboardLayout>
    );
  }

  if (loadError || !creditType) {
    return (
      <DashboardLayout>
        {header}
        <ErrorState
          message={loadError || t('This payment method could not be found.', 'تعذر العثور على طريقة الدفع هذه.')}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </DashboardLayout>
    );
  }

  if (sentAmount !== null) {
    return (
      <DashboardLayout>
        {header}
        <section className="flex w-full max-w-[578px] flex-col gap-4 rounded-2xl border border-gray-200 p-5 dark:border-gray-700 sm:p-6">
          <h2 ref={sentRef} tabIndex={-1} className="text-xl font-semibold text-app-black focus:outline-none dark:text-white">
            {t('Request under review', 'طلبك قيد المراجعة')}
          </h2>
          <p className="text-gray-700 dark:text-gray-200">
            {t('We received your request for ', 'استلمنا طلبك بقيمة ')}
            <bdi className="font-semibold">{formatPrice(sentAmount)}</bdi>
            {t(
              '. The credits are added to your balance once we confirm the payment, and we will notify you.',
              '. يُضاف الرصيد إلى حسابك بعد تأكيد الدفعة، وسنرسل لك إشعارًا.'
            )}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button href="/account-dashboard/my-payments" className="min-h-[44px]">{t('See my payments', 'عرض دفعاتي')}</Button>
            <Button href="/categories" variant="outline" className="min-h-[44px]">{t('Browse products', 'تصفح المنتجات')}</Button>
          </div>
        </section>
      </DashboardLayout>
    );
  }

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(creditType.number);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  };

  const chooseReceipt = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // so the same file can be chosen again
    if (!file) return;
    if (!RECEIPT_TYPES.includes(file.type)) {
      setReceipt(null);
      setErrors((e) => ({ ...e, receipt: t('Choose a JPG, PNG, GIF or WebP picture.', 'اختر صورة بصيغة JPG أو PNG أو GIF أو WebP.') }));
    } else if (file.size > RECEIPT_MAX_BYTES) {
      setReceipt(null);
      setErrors((e) => ({ ...e, receipt: t('This picture is larger than 5 MB. Choose a smaller one.', 'حجم الصورة أكبر من 5 ميغابايت. اختر صورة أصغر.') }));
    } else {
      setReceipt(file);
      setErrors((e) => ({ ...e, receipt: undefined }));
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || !user) return;

    const amount = parseDollars(amountInput);
    const found: Errors = {};
    if (amount === null || amount < MIN_AMOUNT) {
      found.amount = t('Enter the amount you sent, at least $1. For example: 25 or 25.50', 'أدخل المبلغ الذي أرسلته، 1$ على الأقل. مثال: 25 أو 25.50');
    }
    if (!receipt) found.receipt = t('Attach a picture of the receipt.', 'أرفق صورة الإيصال.');
    setErrors(found);
    if (found.amount) {
      document.getElementById('credit-amount')?.focus();
      return;
    }
    if (found.receipt || amount === null || !receipt) {
      receiptRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      // The customer and the status are set by the API.
      const formData = new FormData();
      formData.append('amount', String(amount));
      formData.append('receipt_image', receipt);
      formData.append('credits_types_id', String(creditType.id));

      const response = await submitCreditRequest(formData);
      const requestId = response?.id || response?.credit_transfer_id || `req_${Date.now()}_${user.id}`;
      addPendingRequest(String(requestId), amount, locale);
      setSentAmount(amount);
    } catch (error) {
      setErrors({ form: toMessage(error, locale) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const step = (n: number, title: string) => (
    <h2 className="text-lg font-semibold text-app-black dark:text-white">
      <span className="text-app-red">{n}. </span>
      {title}
    </h2>
  );

  return (
    <DashboardLayout>
      {header}
      <form noValidate onSubmit={handleSubmit} className="flex w-full max-w-[578px] flex-col gap-8">
        <section className="flex flex-col gap-3">
          {step(1, t('Send the money', 'أرسل المبلغ'))}
          <p className="text-gray-700 dark:text-gray-200">
            {t('Send it with ', 'أرسله عبر ')}<bdi>{creditType.title}</bdi>{t(' to this number:', ' إلى هذا الرقم:')}
          </p>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-gray-300 py-1.5 pe-1.5 ps-5 dark:border-gray-600">
            <bdi dir="ltr" className="min-w-0 break-all text-lg font-semibold text-app-black dark:text-white">{creditType.number}</bdi>
            <Button variant="outline" className="min-h-[44px] shrink-0" onClick={copyNumber}>
              {copied === 'yes' ? <CheckIcon className="h-5 w-5" aria-hidden="true" /> : <ClipboardDocumentIcon className="h-5 w-5" aria-hidden="true" />}
              {copied === 'yes' ? t('Copied', 'تم النسخ') : t('Copy', 'نسخ')}
            </Button>
          </div>
          <p role="status" className={copied === 'failed' ? 'text-sm text-app-red' : 'sr-only'}>
            {copied === 'yes' && t('Number copied', 'تم نسخ الرقم')}
            {copied === 'failed' && t('The number could not be copied. Select it and copy it yourself.', 'تعذر نسخ الرقم. حدده وانسخه بنفسك.')}
          </p>
        </section>

        <section className="flex flex-col gap-3">
          {step(2, t('Enter the amount you sent', 'أدخل المبلغ الذي أرسلته'))}
          <FormField label={t('Amount in US dollars', 'المبلغ بالدولار الأمريكي')} error={errors.amount}>
            {/* Kept exactly as typed and read on submit. Dropping characters while typing
                turned "10,5" into 105 and "-5" into 5. */}
            <Input
              id="credit-amount"
              name="amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              dir="ltr"
              className="rtl:text-right"
              placeholder="0.00"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setErrors((all) => ({ ...all, amount: undefined }));
              }}
            />
          </FormField>
        </section>

        <section className="flex flex-col gap-3">
          {step(3, t('Attach the receipt', 'أرفق الإيصال'))}
          {/* sr-only, not hidden: a hidden input cannot be reached with the keyboard. */}
          <label
            className={clsx(
              'relative flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border border-dashed px-5 py-3 hover:bg-app-red/5 focus-within:ring-2 focus-within:ring-app-red focus-within:ring-offset-2 dark:focus-within:ring-offset-background-dark',
              errors.receipt ? 'border-app-red' : 'border-gray-400 dark:border-gray-500'
            )}
          >
            <PaperClipIcon className="h-5 w-5 shrink-0 text-app-red" aria-hidden="true" />
            <span className="min-w-0 flex-1 break-all text-app-black dark:text-white">
              {receipt ? <bdi>{receipt.name}</bdi> : t('Choose a screenshot or photo', 'اختر لقطة شاشة أو صورة')}
            </span>
            {receipt && <span className="shrink-0 font-semibold text-app-red underline">{t('Change', 'تغيير')}</span>}
            <input
              ref={receiptRef}
              type="file"
              accept={RECEIPT_TYPES.join(',')}
              aria-invalid={Boolean(errors.receipt) || undefined}
              aria-describedby="receipt-help"
              onChange={chooseReceipt}
              className="sr-only"
            />
          </label>
          <p id="receipt-help" role={errors.receipt ? 'alert' : undefined} className={errors.receipt ? 'text-xs font-semibold text-red-600 dark:text-red-400' : 'text-xs text-gray-600 dark:text-gray-300'}>
            {errors.receipt || t('JPG, PNG, GIF or WebP, up to 5 MB.', 'JPG أو PNG أو GIF أو WebP، حتى 5 ميغابايت.')}
          </p>
        </section>

        {errors.form && <p role="alert" className="font-semibold text-red-600 dark:text-red-400">{errors.form}</p>}

        {user && !isApproved ? (
          // Identity verification comes before adding credits.
          <div className="flex flex-col gap-3 rounded-2xl border border-orange-300 p-4 text-app-black dark:text-white">
            <p>
              {user.verification_status === 'pending'
                ? t('Your account is under review. You can add credits once it is approved.', 'حسابك قيد المراجعة. يمكنك إضافة الرصيد بعد الموافقة عليه.')
                : t('Verify your identity before adding credits.', 'تحقق من هويتك قبل إضافة الرصيد.')}
            </p>
            {user.verification_status !== 'pending' && (
              <Button href="/account-verification" className="min-h-[44px] self-start">{t('Verify my identity', 'التحقق من هويتي')}</Button>
            )}
          </div>
        ) : (
          <Button type="submit" size="lg" loading={isSubmitting} className="self-start">
            {t('Send request', 'إرسال الطلب')}
          </Button>
        )}
      </form>
    </DashboardLayout>
  );
}
