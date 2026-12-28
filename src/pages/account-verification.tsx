import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import Image from "next/image";
import {
  FiCamera,
  FiUpload,
  FiRefreshCw,
  FiX,
  FiSend,
  FiShield,
  FiCreditCard,
  FiUser,
  FiArrowRight,
} from "react-icons/fi";
import PageLayout from "@/components/ui/page-layout";
import PendingApprovalModal from "@/components/ui/pending-approval-modal";
import { useAuth } from "@/context/AuthContext";
import { submitKyc } from "@/services/api.service";
import { getErrorMessage } from "@/utils/getErrorMessage";

/** What the API accepts (KycController): checked here so a wrong file is refused at once. */
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

type SlotKey = "id_front" | "id_back" | "selfie";

interface SlotState {
  blob: Blob | null;
  preview: string | null;
}

const primaryBtn =
  "inline-flex items-center justify-center gap-2 bg-app-red text-white rounded-full font-bold px-4 py-2.5 min-h-[44px] hover:bg-app-red-hover border border-app-red transition-colors duration-200 disabled:opacity-60";
const outlineBtn =
  "inline-flex items-center justify-center gap-2 border border-app-red text-app-red rounded-full font-semibold px-4 py-2.5 min-h-[44px] hover:bg-app-red hover:text-white transition-colors duration-200";
const neutralBtn =
  "inline-flex items-center justify-center gap-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 rounded-full font-semibold px-4 py-2.5 min-h-[44px] hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200";

export default function AccountVerificationPage() {
  const router = useRouter();
  const { locale } = router;
  const isArabic = locale === "ar";
  const { user, isAuthenticated, loading, refreshUserData } = useAuth();
  const { status: sessionStatus } = useSession();

  const [slots, setSlots] = useState<Record<SlotKey, SlotState>>({
    id_front: { blob: null, preview: null },
    id_back: { blob: null, preview: null },
    selfie: { blob: null, preview: null },
  });
  const [activeCamera, setActiveCamera] = useState<SlotKey | null>(null);
  const [cameraError, setCameraError] = useState<SlotKey | null>(null);
  // Unlike cameraError, not reset when another camera button is pressed: once the camera has
  // failed, the selfie can be uploaded until the camera works.
  const [cameraFailed, setCameraFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [slotErrors, setSlotErrors] = useState<Partial<Record<SlotKey, string>>>({});
  const [showPendingModal, setShowPendingModal] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const t = (en: string, ar: string) => (isArabic ? ar : en);

  // Redirect users who don't belong here
  useEffect(() => {
    // On a full load the session is not known yet: that is not the same as signed out.
    if (loading || sessionStatus === "loading") return;
    if (!isAuthenticated || !user) {
      router.replace("/auth/signin?callbackUrl=/account-verification");
      return;
    }
    if (user.verification_status === "approved") {
      router.replace("/");
    }
  }, [loading, sessionStatus, isAuthenticated, user, router]);

  const setSlot = (key: SlotKey, blob: Blob | null) => {
    setSlotErrors((prev) => ({ ...prev, [key]: undefined }));
    setSlots((prev) => {
      if (prev[key].preview) URL.revokeObjectURL(prev[key].preview as string);
      return {
        ...prev,
        [key]: { blob, preview: blob ? URL.createObjectURL(blob) : null },
      };
    });
  };

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setActiveCamera(null);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const startCamera = async (target: SlotKey) => {
    setCameraError(null);
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: target === "selfie" ? "user" : "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraFailed(false);
      setActiveCamera(target);
      // Wait for the video element to render before attaching the stream
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError(target);
      setCameraFailed(true);
    }
  };

  const captureImage = () => {
    const video = videoRef.current;
    const target = activeCamera;
    if (!video || !target) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) {
        setSlot(target, blob);
        stopCamera();
      }
    }, "image/jpeg", 0.9);
  };

  const handleUpload = (key: SlotKey) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Choosing the same file again after an error must fire a change event again.
    event.target.value = "";
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type) || file.size > MAX_PHOTO_BYTES) {
      const message = PHOTO_TYPES.includes(file.type)
        ? t("This photo is larger than 5 MB. Choose a smaller one.", "حجم هذه الصورة أكبر من 5 ميغابايت. اختر صورة أصغر.")
        : t("Choose a JPG, PNG or WebP photo.", "اختر صورة بصيغة JPG أو PNG أو WebP.");
      setSlotErrors((prev) => ({ ...prev, [key]: message }));
      return;
    }
    if (activeCamera === key) stopCamera();
    setSlot(key, file);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    const { id_front, id_back, selfie } = slots;
    if (!id_front.blob || !id_back.blob || !selfie.blob) {
      const missing: Partial<Record<SlotKey, string>> = {
        ...(!id_front.blob && { id_front: t("Add a photo of the front of your ID.", "أضف صورة للوجه الأمامي من بطاقة الهوية.") }),
        ...(!id_back.blob && { id_back: t("Add a photo of the back of your ID.", "أضف صورة للوجه الخلفي من بطاقة الهوية.") }),
        ...(!selfie.blob && { selfie: t("Add a selfie.", "أضف صورة شخصية.") }),
      };
      // A wrong file already explains itself; "missing" would hide why it was not taken.
      setSlotErrors((prev) => ({ ...missing, ...Object.fromEntries(Object.entries(prev).filter(([, message]) => message)) }));
      const first = Object.keys(missing)[0];
      document.getElementById(`kyc-${first}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("id_front", id_front.blob, "id_front.jpg");
      formData.append("id_back", id_back.blob, "id_back.jpg");
      formData.append("selfie", selfie.blob, "selfie.jpg");

      await submitKyc(locale || "en", formData);
      await refreshUserData(true);
      setShowPendingModal(true);
    } catch (err) {
      setError(getErrorMessage(err, t(
        "Failed to submit documents. Please try again.",
        "فشل إرسال المستندات. يرجى المحاولة مرة أخرى."
      )));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user) return null;

  // Documents already submitted — show the "under review" state
  if (user.verification_status === "pending" && !showPendingModal) {
    return (
      <PageLayout>
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background-dark py-8 sm:py-12 px-4">
          <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6 sm:p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-app-red/10 text-app-red">
              <FiShield className="h-7 w-7" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-app-red mb-3">
              {t("ACCOUNT UNDER REVIEW", "الحساب قيد المراجعة")}
            </h1>
            <p className="text-app-black dark:text-white text-sm sm:text-base mb-6">
              {t(
                "Your verification documents have been submitted and are being reviewed. We will email you when the review is done.",
                "تم إرسال مستندات التحقق الخاصة بك وهي قيد المراجعة. سنرسل إليك بريداً إلكترونياً عند انتهاء المراجعة."
              )}
            </p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className={`${primaryBtn} w-full py-3`}
            >
              {t("BROWSE PRODUCTS", "تصفح المنتجات")}
              <FiArrowRight className="h-5 w-5 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </PageLayout>
    );
  }

  const captureSlot = (key: SlotKey, label: string) => {
    const isSelfie = key === "selfie";
    const isCameraOn = activeCamera === key;
    const { preview } = slots[key];
    const hasImage = !!slots[key].blob;
    const LabelIcon = isSelfie ? FiUser : FiCreditCard;

    const takeLabel = hasImage
      ? isSelfie
        ? t("Retake Selfie", "إعادة التقاط الصورة")
        : t("Retake Photo", "إعادة التقاط الصورة")
      : isSelfie
        ? t("Take a Selfie", "التقاط صورة شخصية")
        : t("Take Photo", "التقاط صورة");

    const uploadLabel = hasImage
      ? t("Change Photo", "تغيير الصورة")
      : t("Upload Photo", "تحميل الصورة");

    return (
      <div
        id={`kyc-${key}`}
        role="group"
        tabIndex={-1}
        aria-labelledby={`kyc-${key}-label`}
        aria-describedby={slotErrors[key] ? `kyc-${key}-error` : undefined}
        className="flex flex-col gap-2 focus:outline-none"
      >
        <p id={`kyc-${key}-label`} className="flex items-center gap-2 text-app-black dark:text-white font-semibold">
          <LabelIcon className="h-4 w-4 text-app-red" aria-hidden="true" />
          {label}
        </p>

        {isCameraOn && (
          <div className="flex flex-col gap-2">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full max-h-[60vh] rounded-xl border border-gray-200 dark:border-gray-600 bg-black object-cover${isSelfie ? " -scale-x-100" : ""}`}
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <button type="button" onClick={captureImage} className={`${primaryBtn} flex-1`}>
                <FiCamera className="h-5 w-5" />
                {t("Capture", "التقاط")}
              </button>
              <button type="button" onClick={stopCamera} className={`${neutralBtn} flex-1`}>
                <FiX className="h-5 w-5" />
                {t("Cancel", "إلغاء")}
              </button>
            </div>
          </div>
        )}

        {!isCameraOn && preview && (
          <div className="relative w-full h-40 sm:h-44 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-600">
            <Image src={preview} alt={label} fill className="object-cover" unoptimized />
          </div>
        )}

        {!isCameraOn && (
          <div className="flex flex-col sm:flex-row gap-2">
            <button type="button" onClick={() => startCamera(key)} className={`${outlineBtn} flex-1`}>
              {hasImage ? <FiRefreshCw className="h-5 w-5" /> : <FiCamera className="h-5 w-5" />}
              {takeLabel}
            </button>
            {(!isSelfie || cameraFailed) && (
              // sr-only, not hidden: a hidden input cannot be reached with the keyboard.
              <label className={`${outlineBtn} relative flex-1 cursor-pointer focus-within:ring-2 focus-within:ring-app-red focus-within:ring-offset-2`}>
                <FiUpload className="h-5 w-5" />
                {uploadLabel}
                <input type="file" accept={PHOTO_TYPES.join(",")} aria-label={`${uploadLabel}: ${label}`} onChange={handleUpload(key)} className="sr-only" />
              </label>
            )}
          </div>
        )}

        {slotErrors[key] && (
          <p id={`kyc-${key}-error`} className="text-sm font-semibold text-red-600 dark:text-red-400" role="alert">
            {slotErrors[key]}
          </p>
        )}

        {cameraError === key && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {t(
              "Camera unavailable or permission denied. You can upload a photo instead.",
              "الكاميرا غير متاحة أو تم رفض الإذن. يمكنك تحميل صورة بدلاً من ذلك."
            )}
          </p>
        )}
      </div>
    );
  };

  return (
    <>
      <PageLayout>
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background-dark py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md sm:max-w-lg lg:max-w-xl w-full space-y-6">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-app-red/10 text-app-red">
                <FiShield className="h-7 w-7" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-app-red mb-1 tracking-tight">
                {t("VERIFY YOUR IDENTITY", "تحقق من هويتك")}
              </h1>
              <p className="text-app-black dark:text-white text-sm sm:text-base">
                {t(
                  "To keep our platform safe, please provide photos of your ID and a selfie. You can take each photo with your camera or upload it. We review your documents, then email you the result.",
                  "للحفاظ على أمان منصتنا، يرجى تقديم صور بطاقة الهوية وصورة شخصية. يمكنك التقاط كل صورة بالكاميرا أو تحميلها. نراجع مستنداتك ثم نرسل إليك النتيجة بالبريد الإلكتروني."
                )}
              </p>
              {user.verification_status === "rejected" && (
                <div className="mt-4 rounded-xl border border-red-500 dark:border-red-400 p-4 text-start text-sm text-app-black dark:text-white">
                  <p className="font-semibold text-red-600 dark:text-red-400">
                    {t("Your previous documents were rejected.", "تم رفض مستنداتك السابقة.")}
                  </p>
                  {user.rejection_reason && (
                    <p className="mt-1 whitespace-pre-line break-words">
                      <span className="font-semibold">{t("Reason:", "السبب:")}</span> {user.rejection_reason}
                    </p>
                  )}
                  <p className="mt-1">{t("Please send new, clear photos.", "يرجى إرسال صور جديدة وواضحة.")}</p>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-5 sm:p-8">
              <p className="mb-6 text-sm text-gray-600 dark:text-gray-300">
                {t("Photos must be JPG, PNG or WebP, up to 5 MB each.", "يجب أن تكون الصور بصيغة JPG أو PNG أو WebP، وبحجم لا يتجاوز 5 ميغابايت لكل صورة.")}
              </p>
              {error && (
                <div role="alert" className="w-full mb-4 text-center text-red-600 dark:text-red-400 text-sm font-semibold">
                  {error}
                </div>
              )}

              <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 gap-4 sm:gap-6">
                  {captureSlot("id_front", t("ID card, front", "بطاقة الهوية، الوجه الأمامي"))}
                  {captureSlot("id_back", t("ID card, back", "بطاقة الهوية، الوجه الخلفي"))}
                </div>
                {captureSlot("selfie", t("Selfie", "صورة شخصية"))}

                {submitting ? (
                  <div className="w-full flex justify-center items-center py-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-red"></div>
                  </div>
                ) : (
                  <button type="submit" className={`${primaryBtn} w-full py-3 text-base`}>
                    <FiSend className="h-5 w-5 rtl:-scale-x-100" />
                    {t("SUBMIT FOR REVIEW", "إرسال للمراجعة")}
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>
      </PageLayout>

      <PendingApprovalModal
        isOpen={showPendingModal}
        onClose={() => {
          setShowPendingModal(false);
          router.push("/");
        }}
        onOkay={() => {
          setShowPendingModal(false);
          router.push("/");
        }}
        locale={locale || "en"}
      />
    </>
  );
}
