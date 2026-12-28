import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import api from "@/utils/api";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { Button } from "@/components/ui/primitives/Button";
import { Input } from "@/components/ui/primitives/Input";

type Status = { enabled: boolean; confirmed_at: string | null; recovery_codes_left: number; remembered_devices: number };
type Step = "idle" | "password" | "scan" | "codes";

/**
 * Optional two-factor for the signed-in customer. Once it is on, the card is status only: turning
 * it off or replacing recovery codes goes through staff (CMS > Users > 2FA), so a stolen session
 * finds nothing to switch off here. Setup asks for the account password first; an account created with Google has none it knows, so a sign-in made in
 * the last ten minutes counts too (the server decides, we just send the password when typed).
 */
export default function TwoFactorCard() {
  const { locale } = useRouter();
  const lang = locale === "ar" ? "ar" : "en";
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  const queryClient = useQueryClient();
  const base = `/${lang}/user/two-factor`;

  const status = useQuery<Status>({
    queryKey: ["two-factor-status", lang],
    queryFn: async () => (await api.get(base)).data,
    networkMode: "always",
    retry: false,
  });

  const [step, setStep] = useState<Step>("idle");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reset = () => {
    setStep("idle");
    setPassword("");
    setCode("");
    setSetup(null);
    setSaved(false);
    setCopied(false);
    setError("");
  };
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["two-factor-status"] });

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(getErrorMessage(err, t("Something went wrong. Please try again.", "حدث خطأ ما. يرجى المحاولة مرة أخرى.")));
    } finally {
      setBusy(false);
    }
  };

  const begin = () =>
    run(async () => {
      const res = await api.post(`${base}/setup`, { current_password: password || undefined });
      setSetup({ secret: res.data.secret, qr: res.data.qr });
      setPassword("");
      setStep("scan");
    });

  const confirm = () =>
    run(async () => {
      const res = await api.post(`${base}/confirm`, { code });
      setCodes(res.data.recovery_codes);
      setCode("");
      setSetup(null);
      setStep("codes");
      refresh();
    });

  const forgetDevices = () =>
    run(async () => {
      await api.delete(`${base}/devices`);
      setNotice(t("Remembered devices were signed out.", "تم تسجيل الخروج من الأجهزة المحفوظة."));
      refresh();
    });

  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied(true);
    } catch {
      setError(t("Could not copy. Select the codes and copy them by hand.", "تعذر النسخ. حدد الرموز وانسخها يدويًا."));
    }
  };

  const downloadCodes = () => {
    const blob = new Blob([codes.join("\n") + "\n"], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "bechaalany-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const box = "border border-gray-300 dark:border-[#444] rounded-2xl p-5 mt-10";
  const enabled = status.data?.enabled;
  const addedOn = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === "ar" ? "ar-LB-u-nu-latn" : "en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <section className={box} aria-labelledby="two-factor-title">
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <div id="two-factor-title" className="text-lg font-semibold text-app-black dark:text-white">
          {t("Two-factor authentication", "المصادقة الثنائية")}
        </div>
        {enabled && step === "idle" && (
          <span className="rounded-full bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200 px-3 py-0.5 text-sm font-semibold">
            {t("On", "مفعّلة")}
          </span>
        )}
      </div>

      {status.isLoading && <p className="text-sm text-gray-500">{t("Loading…", "جارٍ التحميل…")}</p>}
      {status.isError && <p className="text-sm text-red-600 dark:text-red-400">{t("Could not load this setting.", "تعذر تحميل هذا الإعداد.")}</p>}
      {notice && step === "idle" && <p className="text-sm text-green-700 dark:text-green-400 mb-3">{notice}</p>}

      {status.data && step === "idle" && !enabled && (
        <>
          <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
            {t(
              "Add a second step when you sign in: a 6-digit code from an authenticator app on your phone.",
              "أضف خطوة ثانية عند تسجيل الدخول: رمز من 6 أرقام من تطبيق مصادقة على هاتفك."
            )}
          </p>
          <Button type="button" onClick={() => { setNotice(""); setStep("password"); }}>
            {t("Turn on", "تفعيل")}
          </Button>
        </>
      )}

      {status.data && step === "idle" && enabled && (
        <div className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
          <p>
            {t(
              "Your account is protected. We ask for a code from your authenticator app when you sign in.",
              "حسابك محمي. نطلب رمزًا من تطبيق المصادقة عند تسجيل الدخول."
            )}
          </p>
          <dl className="divide-y divide-gray-200 dark:divide-[#444] border-y border-gray-200 dark:border-[#444]">
            <div className="flex justify-between gap-4 py-3">
              <dt>{t("Authenticator app", "تطبيق المصادقة")}</dt>
              <dd className="font-semibold">
                {status.data.confirmed_at
                  ? t(`Added ${addedOn(status.data.confirmed_at)}`, `أُضيف في ${addedOn(status.data.confirmed_at)}`)
                  : t("Added", "مضاف")}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt>{t("Recovery codes left", "رموز الاسترداد المتبقية")}</dt>
              <dd className={`font-semibold ${status.data.recovery_codes_left <= 2 ? "text-red-600 dark:text-red-400" : ""}`}>
                {status.data.recovery_codes_left}
              </dd>
            </div>
            {status.data.remembered_devices > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                <dt>{t(`Remembered devices: ${status.data.remembered_devices}`, `الأجهزة المحفوظة: ${status.data.remembered_devices}`)}</dt>
                <dd>
                  <Button type="button" variant="outline" onClick={forgetDevices} loading={busy}>
                    {t("Forget all", "نسيان الكل")}
                  </Button>
                </dd>
              </div>
            )}
          </dl>
          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
          <p>
            {t("New phone, or running out of recovery codes?", "هاتف جديد أو أوشكت رموز الاسترداد على النفاد؟")}{" "}
            <Link href="/contact-us" className="font-semibold text-app-red underline">
              {t("Contact support", "تواصل مع الدعم")}
            </Link>
          </p>
        </div>
      )}

      {step === "password" && (
        <div className="space-y-3 max-w-sm">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {t("Confirm it is you.", "أكّد أنك أنت.")}{" "}
            {t("Enter your password. If you signed in with Google, you can leave it empty right after signing in.", "أدخل كلمة المرور. إذا سجّلت الدخول عبر Google يمكنك تركها فارغة بعد تسجيل الدخول مباشرة.")}
          </p>
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" aria-label={t("Password", "كلمة المرور")} />
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex gap-3">
            <Button type="button" loading={busy} onClick={begin}>
              {t("Continue", "متابعة")}
            </Button>
            <Button type="button" variant="outline" onClick={reset}>{t("Cancel", "إلغاء")}</Button>
          </div>
        </div>
      )}

      {step === "scan" && setup && (
        <div className="space-y-3 max-w-sm">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {t("Scan this with an authenticator app (Google Authenticator, Microsoft Authenticator, Authy…), then enter the 6-digit code it shows.", "امسح هذا الرمز بتطبيق مصادقة (Google Authenticator أو Microsoft Authenticator أو Authy…) ثم أدخل الرمز المكوّن من 6 أرقام الذي يعرضه.")}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt={t("QR code for your authenticator app", "رمز QR لتطبيق المصادقة")} width={220} height={220} className="bg-white p-2 rounded-lg" />
          <p className="text-xs text-gray-600 dark:text-gray-400 break-all" dir="ltr">
            {t("Or type this key:", "أو أدخل هذا المفتاح:")} <code>{setup.secret}</code>
          </p>
          <Input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} autoComplete="one-time-code" dir="ltr" placeholder="123456" aria-label={t("Code", "الرمز")} />
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex gap-3">
            <Button type="button" loading={busy} onClick={confirm}>{t("Verify and turn on", "تحقق وفعّل")}</Button>
            <Button type="button" variant="outline" onClick={reset}>{t("Cancel", "إلغاء")}</Button>
          </div>
        </div>
      )}

      {step === "codes" && (
        <div className="space-y-3 max-w-sm">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {t("Save these recovery codes now. Each works once if you lose your phone. They will not be shown again.", "احفظ رموز الاسترداد هذه الآن. كل رمز يعمل مرة واحدة إذا فقدت هاتفك. لن تُعرض مرة أخرى.")}
          </p>
          <ul className="grid grid-cols-2 gap-2 font-mono text-sm" dir="ltr">
            {codes.map((c) => (<li key={c} className="bg-gray-100 dark:bg-[#232323] rounded px-2 py-1">{c}</li>))}
          </ul>
          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={copyCodes}>{copied ? t("Copied", "تم النسخ") : t("Copy", "نسخ")}</Button>
            <Button type="button" variant="outline" onClick={downloadCodes}>{t("Download .txt", "تنزيل .txt")}</Button>
          </div>
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
            {t("I saved them", "لقد حفظتها")}
          </label>
          <Button type="button" disabled={!saved} onClick={() => { reset(); setCodes([]); }}>{t("Done", "تم")}</Button>
        </div>
      )}
    </section>
  );
}
