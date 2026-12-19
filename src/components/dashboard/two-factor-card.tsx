import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/router";
import api from "@/utils/api";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { Button } from "@/components/ui/primitives/Button";
import { Input } from "@/components/ui/primitives/Input";

type Status = { enabled: boolean; confirmed_at: string | null; recovery_codes_left: number; remembered_devices: number };
type Step = "idle" | "password" | "scan" | "codes" | "regenerate" | "disable";

/**
 * Optional two-factor for the signed-in customer. Setup and the sensitive actions ask for the
 * account password first; an account created with Google has none it knows, so a sign-in made in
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reset = () => {
    setStep("idle");
    setPassword("");
    setCode("");
    setSetup(null);
    setSaved(false);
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

  const regenerate = () =>
    run(async () => {
      const res = await api.post(`${base}/recovery-codes`, { current_password: password || undefined, code });
      setCodes(res.data.recovery_codes);
      setPassword("");
      setCode("");
      setStep("codes");
      refresh();
    });

  const disable = () =>
    run(async () => {
      await api.delete(base, { data: { current_password: password || undefined, code } });
      reset();
      setNotice(t("Two-factor authentication is off.", "تم إيقاف المصادقة الثنائية."));
      refresh();
    });

  const forgetDevices = () =>
    run(async () => {
      await api.delete(`${base}/devices`);
      setNotice(t("Remembered devices were signed out.", "تم تسجيل الخروج من الأجهزة المحفوظة."));
      refresh();
    });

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

  return (
    <section className={box} aria-labelledby="two-factor-title">
      <div id="two-factor-title" className="text-[22px] font-semibold text-app-red mb-2">
        {t("Two-factor authentication", "المصادقة الثنائية")}
      </div>

      {status.isLoading && <p className="text-sm text-gray-500">{t("Loading…", "جارٍ التحميل…")}</p>}
      {status.isError && <p className="text-sm text-red-600">{t("Could not load this setting.", "تعذر تحميل هذا الإعداد.")}</p>}
      {notice && step === "idle" && <p className="text-sm text-green-700 mb-3">{notice}</p>}

      {status.data && step === "idle" && (
        <>
          <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
            {enabled
              ? t(
                  `On. Recovery codes left: ${status.data.recovery_codes_left}. Remembered devices: ${status.data.remembered_devices}.`,
                  `مفعّلة. رموز الاسترداد المتبقية: ${status.data.recovery_codes_left}. الأجهزة المحفوظة: ${status.data.remembered_devices}.`
                )
              : t(
                  "Add a second step when you sign in: a 6-digit code from an authenticator app on your phone.",
                  "أضف خطوة ثانية عند تسجيل الدخول: رمز من 6 أرقام من تطبيق مصادقة على هاتفك."
                )}
          </p>
          <div className="flex flex-wrap gap-3">
            {!enabled && (
              <Button type="button" onClick={() => { setNotice(""); setStep("password"); }}>
                {t("Turn on", "تفعيل")}
              </Button>
            )}
            {enabled && (
              <>
                <Button type="button" variant="outline" onClick={() => { setNotice(""); setStep("regenerate"); }}>
                  {t("New recovery codes", "رموز استرداد جديدة")}
                </Button>
                {status.data.remembered_devices > 0 && (
                  <Button type="button" variant="outline" onClick={forgetDevices} loading={busy}>
                    {t("Forget remembered devices", "نسيان الأجهزة المحفوظة")}
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={() => { setNotice(""); setStep("disable"); }}>
                  {t("Turn off", "إيقاف")}
                </Button>
              </>
            )}
          </div>
        </>
      )}

      {(step === "password" || step === "regenerate" || step === "disable") && (
        <div className="space-y-3 max-w-sm">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {t("Confirm it is you.", "أكّد أنك أنت.")}{" "}
            {t("Enter your password. If you signed in with Google, you can leave it empty right after signing in.", "أدخل كلمة المرور. إذا سجّلت الدخول عبر Google يمكنك تركها فارغة بعد تسجيل الدخول مباشرة.")}
          </p>
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" aria-label={t("Password", "كلمة المرور")} />
          {step !== "password" && (
            <Input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" dir="ltr" placeholder={t("Authenticator or recovery code", "رمز المصادقة أو الاسترداد")} aria-label={t("Code", "الرمز")} />
          )}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-3">
            <Button type="button" loading={busy} onClick={step === "password" ? begin : step === "regenerate" ? regenerate : disable}>
              {step === "password" ? t("Continue", "متابعة") : step === "regenerate" ? t("Generate", "إنشاء") : t("Turn off", "إيقاف")}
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
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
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
            <Button type="button" variant="outline" onClick={() => navigator.clipboard?.writeText(codes.join("\n"))}>{t("Copy", "نسخ")}</Button>
            <Button type="button" variant="outline" onClick={downloadCodes}>{t("Download .txt", "تنزيل .txt")}</Button>
          </div>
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
