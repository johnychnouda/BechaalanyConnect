import React, { useState, useRef, useEffect } from 'react';
import clsx from 'clsx';
import { useInView } from '@/hooks/use-in-view';
import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import { useSession } from 'next-auth/react';
import BackButton from '@/components/ui/back-button';
import SafeHtml from '@/components/ui/safe-html';
import Breadcrumb from '@/components/ui/breadcrumb';
import PageLayout from '@/components/ui/page-layout';
import Card from '@/components/ui/card';
import OptionPicker, { fitsAsButtons } from '@/components/products/option-picker';
import { calmTitle } from '@/utils/calm-title';
import ImageWithFallback from '@/components/ui/image-with-fallback';
import { fetchProductDetails, saveOrder } from '@/services/api.service';
import { clearOrderKey, orderKeyFor } from '@/utils/order-key';
import { savePurchaseDraft, takePurchaseDraft, type PurchaseDraft } from '@/utils/purchase-draft';
import CatalogEmpty from '@/components/ui/catalog-empty';
import type { FromPriceFields } from '@/components/ui/from-price';
import { productHref } from '@/utils/product-href';
import { useAuth } from '@/context/AuthContext';
import { catalogKey, useCatalogData, type CatalogProps } from '@/hooks/use-catalog-data';
import { loadCatalog } from '@/lib/server-catalog';
import { userTypeOf } from '@/utils/catalog-audience';
import { withSiteName } from '@/constants/page-seo';
import { isolate } from '@/utils/bidi';
import NotFound from '@/pages/404';
import { showError, showSuccess } from '@/utils/toast';
import { useGlobalContext } from "@/context/GlobalContext";
import { useCreditOperations } from "@/services/credits.service";
import SeoHead from "@/components/ui/SeoHead";
import PendingApprovalModal from "@/components/ui/pending-approval-modal";
import ConfirmPurchaseModal from "@/components/ui/confirm-purchase-modal";
import OrderAlreadyPlacedModal from "@/components/ui/order-already-placed-modal";
import { PRODUCT_TYPE_USER_ID, PRODUCT_TYPE_COIN, PRODUCT_TYPE_SOCIAL } from "@/constants/productTypes";
import { toMessage, insufficientCreditsMessage } from "@/utils/error-message";
import { isApiError } from "@/utils/api";
import { useCreditsStore } from "@/store/credits.store";
import { Button } from "@/components/ui/primitives/Button";
import { FormField } from "@/components/ui/primitives/FormField";
import { Input, fieldTone } from "@/components/ui/primitives/Input";
import { LebanesePhoneInput } from "@/components/ui/lebanese-phone-input";
import { AmountStepper } from "@/components/ui/amount-stepper";
import { parseLebanesePhone } from "@/utils/lebanese-phone";
import { amountSpecOf, amountTotal, fromCents, toCents } from "@/utils/amount-input";
import { ErrorState } from "@/components/ui/primitives/ErrorState";
import { Skeleton, SkeletonText } from "@/components/ui/primitives/Skeleton";
import { formatAmount, formatPrice } from '@/utils/money';
import { InputSpec, PRIMARY_PHONE, PRIMARY_USER, inputsFor, purchaseIdentity, textFor, validateInput } from '@/utils/recipient-inputs';

interface ProductVariation {
  id: number;
  name: string;
  description: string;
  full_path: {
    image: string | null;
  }
  price: number;
  product_id: number;
  is_active: number;
  quantity: number | null;
  unit_amount: number | null;
  unit_label: string | null;
  // What the supplier will actually sell in one order. Some suppliers have no
  // quantity parameter at all (usharez quota allocates exactly one bundle), so
  // {min:1,max:1} means "the stepper is a lie" — see maxQty below.
  external_qty_values: { min?: number; max?: number } | null;
  // Smallest / largest quantity the backend accepts (real coins for Coin Recharge
  // products) — the admin's minimum, the supplier's bounds and our own cap.
  // saveOrder refuses anything outside them.
  min_order_quantity?: number;
  max_order_quantity?: number;
  // Coin products only: true = a free amount (the counter), false = one fixed quota.
  // Absent on an older API, which is read as a counter (what every coin product was).
  is_custom_amount?: boolean;
  // Social Media Services (1xpanel): what the supplier publishes about the
  // service, refreshed by every catalog sync. null for every other product.
  external_details?: ServiceDetails | null;
  // What checkout asks for when the supplier declares it (Swift: a WhatsApp number).
  // null/absent = the product type decides. See utils/recipient-inputs.ts.
  input_fields?: InputSpec[] | null;
  // Custom dollar amount only: this viewer's price of each single transfer ("2.5" -> 3.017).
  amount_prices?: Record<string, number>;
  price_variations: PriceVariation[];
}

interface ServiceDetails {
  quality?: string | null;
  speed?: string | null;
  refill?: string | null;
  link?: string | null;
  start_time?: string | null;
  drop?: string | null;
  average_time?: string | null;
  notes?: string[];
}

interface PriceVariation {
  id: number;
  products_variations_id: number;
  price: number;
  user_types_id: number;
}

interface Product {
  id: number;
  name: string;
  description: string;
  slug: string;
  full_path: {
    image: string | null;
  }
  related_products: RelatedProduct[];
  product_type_id: number;
}

interface RelatedProduct extends FromPriceFields {
  id: number;
  name: string;
  slug: string;
  full_path: { image: string | null };
  subcategory?: { slug?: string; category?: { slug?: string } | null } | null;
}

// Type for the selected amount/variation
interface SelectedAmount {
  id: number;
  amount: string;
  price: number;
  image: string | null;
  description: string;
  unitAmount: number | null;
  unitLabel: string | null;
  // Highest quantity the supplier accepts in one order, or null when unbounded.
  // 1 pins the purchase to a single unit and hides the quantity stepper.
  maxQty: number | null;
  // Lowest quantity (coins for Coin Recharge) one order may hold; 1 when unbounded.
  minQty: number;
  // false = a fixed quota (quantity 1), anything else = the typed counter. See showCounter.
  isCustomAmount: boolean;
  details: ServiceDetails | null;
}

interface ProductData {
  product_variations: ProductVariation[];
  product: Product;
  subcategory: string;
  category: string;
  show_products_in_category?: boolean;
}

// Constants, so an empty list is the same list on every render.
const NO_VARIATIONS: ProductVariation[] = [];
const NO_PRODUCTS: RelatedProduct[] = [];

/** The screen without the header and without the phone's Buy bar, which cover a button below them. */
const MAIN_BUTTON_AREA = '-96px 0px -70px 0px';

// Phones: a small picture beside the name, then the order form. The name moves under the
// picture when enlarged text leaves it no room, which is why this is not a grid. Wide screens: the name on top,
// the form on the right, and the description right under the picture (the last row stretches, so
// a tall form does not push it down).
const LAYOUT =
  'flex w-full flex-wrap items-start gap-x-4 gap-y-6 px-4 pb-8 md:px-12 ' +
  "lg:grid lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:gap-x-10 lg:[grid-template-areas:'title_title'_'image_form'_'desc_form']";

const LAYOUT_TITLE = 'max-w-full lg:min-w-0 flex-[1_1_8rem] [grid-area:title]';
const LAYOUT_IMAGE = 'order-first w-[128px] shrink-0 aspect-[16/10] lg:order-none lg:w-full [grid-area:image]';

/** The quantity a variation starts at: its minimum, or 1 when only one can be bought. */
const startQuantity = (amount: { maxQty?: number | null; minQty?: number } | null): number =>
  !amount || amount.maxQty === 1 ? 1 : amount.minQty ?? 1;

const ProductPage: React.FC<CatalogProps<ProductData>> = ({ ssr }) => {
  const router = useRouter();
  const { deductFromBalance } = useCreditOperations();
  const creditsBalance = useCreditsStore((state) => state.balance);
  const { user, isApproved, balanceStatus, refreshUserData } = useAuth();
  // Not `!user`: that is also true for a moment while a customer's session loads.
  const isGuest = useSession().status === 'unauthenticated';
  const [showPendingModal, setShowPendingModal] = useState(false);
  const { refreshOrders, generalData } = useGlobalContext();
  const { locale = 'en' } = router;
  const { single } = router.query;
  const categorySlug = String(router.query.category ?? '');
  const subcategorySlug = String(router.query.subcategory ?? '');
  const productSlug = String(router.query.productId ?? '');
  const { data, error, notFound, isLoading, audience, reload } = useCatalogData<ProductData>(
    ssr,
    productSlug ? `/${locale}${catalogKey(categorySlug, subcategorySlug, productSlug)}` : '',
    () => fetchProductDetails(locale, categorySlug, subcategorySlug, productSlug)
  );
  const productVariations = data?.product_variations ?? NO_VARIATIONS;
  const product = data?.product;
  const relatedProducts = product?.related_products ?? NO_PRODUCTS;
  const currentCategory = data?.category ?? '';
  const currentSubcategory = data?.subcategory ?? '';
  // Subcategory hidden as a storefront level: its products live on the
  // category page, so the breadcrumb and back button skip it.
  const subcategoryHidden = Boolean(data?.show_products_in_category);
  const [submitLoading, setSubmitLoading] = useState(false);
  // Set when the API refuses an order for lack of credits, so the shortfall stays on
  // screen with an "Add credits" link rather than vanishing with the toast.
  const [creditShortfall, setCreditShortfall] = useState<string | null>(null);
  // Which variation is chosen; none chosen means the first. Only the id is state: names
  // and prices come from the data, so they follow a language switch by themselves.
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [recipientPhoneNumber, setRecipientPhoneNumber] = useState('');
  const [recipientUser, setRecipientUser] = useState('');
  // Extra declared inputs beyond the two primary ones, keyed by the input's key.
  const [recipientFields, setRecipientFields] = useState<Record<string, string>>(() => {
    const spec = amountSpecOf(productVariations[0]?.input_fields);
    return spec ? { [spec.key]: String(spec.range.min) } : {};
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  // The input to correct: missing or wrong when Buy was pressed, or refused by the server.
  // Focused from an effect, because closing the confirmation first gives the focus back to the
  // Buy button. An object, so a second refusal counts too.
  const [refusedInput, setRefusedInput] = useState<{ key: string } | null>(null);
  useEffect(() => {
    if (!refusedInput) return;
    const input = document.getElementById(refusedInput.key);
    input?.focus({ preventScroll: true });
    // Centred, so neither the header nor the mobile Buy bar covers it.
    input?.scrollIntoView({ block: 'center' });
  }, [refusedInput]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  // The order the server already had for this purchase (its first reply was lost).
  const [earlierOrder, setEarlierOrder] = useState<{ id?: number; rejected: boolean } | null>(null);


  // The signed-in user's price tier, or null. Matched against product_price_variations
  // below: an admin can set a different price per user type, and the API ships the whole
  // table on every variation for the client to pick from.
  //
  // This reads the flat `user_types_id`, NOT `user_types.id`. The nested relation is only
  // present when /user/profile eager-loads it; when that load was dropped for performance
  // the match silently stopped hitting and every tier user saw the default price while
  // still being charged the tier price by OrderController.
  // Until the profile has loaded, the type the catalog was read for: the server-rendered
  // page then shows the customer's own price from the first paint.
  const userTypeId = user ? user.user_types_id ?? null : userTypeOf(audience);

  // Convert a product variation to the amounts format (localized fields)
  const toAmount = (variation: ProductVariation, index: number): SelectedAmount => ({
      id: variation.id || index,
      // Can be missing in one language.
      amount: variation.name || product?.name || '',
      // products_variations.price (and product_price_variations.price) are MySQL
      // DECIMAL columns with no ->decimal()/->float() cast on the backend models, so
      // the API serialises them as JSON strings ("5.99"), not numbers, even though
      // SelectedAmount.price is typed `number`. Uncoerced, this reached
      // selectedAmount.price.toFixed() below and crashed the page for any variation
      // whose displayed unit price (Coin Recharge products) rendered that line.
      price: Number(
        (userTypeId === null
          ? undefined
          : variation.price_variations?.find(
              (price) => Number(price.user_types_id) === Number(userTypeId)
            )?.price)
          ?? variation.price
      ) || 0,
      image: variation.full_path?.image,
      description: variation.description,
      unitAmount: variation.unit_amount,
      unitLabel: variation.unit_label,
      maxQty: variation.max_order_quantity ?? variation.external_qty_values?.max ?? null,
      minQty: Math.max(1, Number(variation.min_order_quantity) || 1),
      isCustomAmount: variation.is_custom_amount !== false,
      details: variation.external_details ?? null,
    });

  const amounts: SelectedAmount[] = productVariations.map(toAmount);
  const selectedAmount = amounts.find((a) => a.id === chosenId) ?? amounts[0] ?? null;

  // Set here as well as by the effect below, so the first price the server renders is
  // already the one for the smallest order.
  const [quantity, setQuantity] = useState(() => startQuantity(selectedAmount));
  // Coin Recharge: what the customer is typing in the coin field (digits only,
  // may be empty mid-edit). `quantity` holds the parsed coin count.
  const [coinInput, setCoinInput] = useState(() => String(startQuantity(selectedAmount)));

  // What is in the quantity field while it is being edited; null shows `quantity`. Correcting
  // on every key made "25" impossible to type when the smallest order is 10.
  const [quantityText, setQuantityText] = useState<string | null>(null);

  // Some variations are sold one at a time — the supplier's purchase endpoint has
  // no quantity parameter (usharez allocates exactly one quota bundle), so an order
  // for 2 is accepted and charged here, rejected upstream, then auto-refunded. Reset
  // to 1 whenever such a variation is selected; the stepper is hidden for it below.
  // Variations with a minimum (Jawaker sells from 10,000 coins) start at it, so the
  // first price shown is one the backend will accept.
  // Kept above the early returns so the hook order never changes.
  const selectedId = selectedAmount?.id;
  const selectedMaxQty = selectedAmount?.maxQty;
  const selectedMinQty = selectedAmount?.minQty ?? 1;
  useEffect(() => {
    if (selectedId === undefined) return;
    const start = startQuantity({ maxQty: selectedMaxQty, minQty: selectedMinQty });
    setQuantity(start);
    setCoinInput(String(start));
    setQuantityText(null);
  }, [selectedId, selectedMaxQty, selectedMinQty]);

  // Custom dollar amount (Alfa / touch credit): start at the smallest amount. Keyed on
  // primitives, so a language switch keeps what the customer typed.
  const amountSpec = amountSpecOf(productVariations.find((v) => v.id === selectedId)?.input_fields);
  const amountKey = amountSpec?.key;
  const amountStart = amountSpec?.range.min;
  useEffect(() => {
    if (amountKey === undefined || amountStart === undefined) return;
    setRecipientFields((prev) => ({ ...prev, [amountKey]: String(amountStart) }));
    setFieldErrors((prev) => ({ ...prev, [amountKey]: undefined }));
  }, [selectedId, amountKey, amountStart]);

  // Back from signing in: what the guest had chosen and typed before pressing Buy. Dropped if
  // that option is no longer sold, rather than buying another one in its place.
  const [draft, setDraft] = useState<PurchaseDraft | null>(null);
  const signedIn = Boolean(user);
  const productId = product?.id;
  useEffect(() => {
    if (!signedIn || productId === undefined) return;
    const saved = takePurchaseDraft(productId);
    if (!saved || !productVariations.some((v) => v.id === saved.variationId)) return;
    setChosenId(saved.variationId);
    setDraft(saved);
  }, [signedIn, productId, productVariations]);

  // Must stay below the two effects that reset the quantity and the amount for a newly chosen
  // option: it runs after them, so what the customer typed is what remains.
  const typesQuantity = product?.product_type_id === PRODUCT_TYPE_COIN || product?.product_type_id === PRODUCT_TYPE_SOCIAL;
  useEffect(() => {
    if (!draft || draft.variationId !== selectedId) return;
    // A typed count is kept as it was, and the field says what is wrong with it.
    setQuantity(typesQuantity ? draft.quantity : Math.min(selectedMaxQty ?? Infinity, Math.max(selectedMinQty, draft.quantity)));
    setCoinInput(draft.coinInput);
    setRecipientUser(draft.recipientUser);
    setRecipientPhoneNumber(draft.recipientPhoneNumber);
    setRecipientFields((prev) => ({ ...prev, ...draft.recipientFields }));
    setDraft(null);
  }, [draft, selectedId, selectedMinQty, selectedMaxQty, typesQuantity]);

  const [mainButtonRef, mainButtonInView] = useInView(MAIN_BUTTON_AREA);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const dropdownTriggerRef = useRef<HTMLButtonElement>(null);
  // The arrow's hint animation plays once per page view, until the customer
  // first opens or focuses the dropdown.
  const [arrowHintDone, setArrowHintDone] = useState(false);

  // The dropdown is shown only when there is a real choice. A single variation is
  // already selected (the first one is), so it renders as plain text.
  // A coin product with several rows (fixed quotas next to a custom counter) shows it
  // too; a coin product with one row shows neither picker nor static row. Counted at
  // render time: supplier stock can change the number of variations between visits.
  const showVariationPicker = productVariations.length > 1;
  useEffect(() => {
    if (!showVariationPicker) setDropdownOpen(false);
  }, [showVariationPicker]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // `role="listbox"` with no keyboard support is worse than a native
  // <select> — this was mouse-only. Escape closes and returns focus to the
  // trigger; ArrowUp/ArrowDown move between options, Home/End jump to the ends,
  // Tab closes the list and moves on. Opening focuses the selected option (e.g. via
  // ArrowDown on the trigger, handled in its own onKeyDown below).
  useEffect(() => {
    if (!dropdownOpen) return;

    const options = () =>
      Array.from(dropdownRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []);

    const initial = options().find((o) => o.getAttribute('aria-selected') === 'true') ?? options()[0];
    initial?.focus({ preventScroll: true });
    // Keep the open list out from under the sticky mobile Buy bar.
    dropdownRef.current?.querySelector('[role="listbox"]')?.scrollIntoView({ block: 'nearest' });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setDropdownOpen(false);
        dropdownTriggerRef.current?.focus();
        return;
      }
      if (event.key === 'Tab') {
        setDropdownOpen(false);
        return;
      }
      const list = options();
      if (list.length === 0) return;
      if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        list[event.key === 'Home' ? 0 : list.length - 1]?.focus();
        return;
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

      event.preventDefault();
      const currentIndex = list.indexOf(document.activeElement as HTMLButtonElement);
      const nextIndex =
        event.key === 'ArrowDown'
          ? (currentIndex + 1) % list.length
          : (currentIndex - 1 + list.length) % list.length;
      list[nextIndex]?.focus();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [dropdownOpen]);

  const breadcrumbItems = [
    { label: generalData?.settings.homepage_label || '', href: '/' },
    { label: generalData?.settings.categories_label || '', href: '/categories' },
    { label: calmTitle(currentCategory), href: `/categories/${categorySlug}` },
    ...(subcategoryHidden ? [] : [
      { label: currentSubcategory, href: single ? `/categories/${categorySlug}` : `/categories/${categorySlug}/${subcategorySlug}` },
    ]),
    { label: product?.name || '' }
  ];

  // Show loading state.
  //
  // This used to render a 4-up grid of CATEGORY-card skeletons — no
  // breadcrumb, no back button, no image placeholder, no form shape. Nothing
  // about it resembled the page that followed, so the whole viewport
  // reflowed the instant data arrived. This shape mirrors the real layout
  // below (image | form panel) so nothing jumps.
  if (isLoading) {
    return (
      <PageLayout className="flex flex-col min-h-screen px-0 md:px-0 py-0 bg-white dark:bg-background-dark">
        <div className="w-full max-w-[1440px] mx-auto">
          <div className="w-full px-4 md:px-12 pt-6 pb-2">
            <Skeleton className="h-4 w-64" />
          </div>
          <div className={LAYOUT}>
            <div className={LAYOUT_TITLE}><SkeletonText lines={2} /></div>
            <Skeleton className={LAYOUT_IMAGE} rounded="rounded-xl lg:rounded-2xl" />
            <div className="w-full flex flex-col gap-4 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 sm:p-6 [grid-area:form]">
              <Skeleton className="h-32 w-full" rounded="rounded-xl" />
              <Skeleton className="h-11 w-full" rounded="rounded-full" />
              <Skeleton className="h-16 w-full" rounded="rounded-xl" />
              <Skeleton className="h-12 w-full" rounded="rounded-full" />
            </div>
          </div>
        </div>
      </PageLayout>
    );
  }

  /*
   * A genuine fetch failure and "this product has no variations yet" are different
   * things and must not look the same.
   *
   * Both used to render <ComingSoon />, so whenever the API was unreachable the
   * customer was told the product was an upcoming release — with no error, no retry,
   * and no hint that anything was wrong.
   */
  if (notFound) return <NotFound />;

  if (error) {
    return (
      <PageLayout className="flex flex-col min-h-screen px-0 md:px-0 py-0 bg-white dark:bg-background-dark">
        <div className="w-full px-4 md:px-12 pt-6 pb-2">
          <Breadcrumb items={breadcrumbItems} />
        </div>
        <div className="w-full px-4 md:px-12 mb-4">
          <BackButton label={generalData?.settings.back_button_label} href={single || subcategoryHidden ? `/categories/${categorySlug}` : `/categories/${categorySlug}/${subcategorySlug}`} />
        </div>
        <ErrorState
          message={toMessage(error, locale)}
          onRetry={reload}
          retryLabel={locale === 'en' ? 'Try again' : 'إعادة المحاولة'}
          className="h-64"
        />
      </PageLayout>
    );
  }

  // Never a price: one page address, but each customer type has its own.
  const seoHead = (
    <SeoHead
      seo={{
        title: withSiteName(product?.name, locale),
        description:
          product?.description ||
          (locale === 'ar'
            ? `اشترِ ${isolate(product?.name ?? '')} من ${isolate(currentSubcategory)} على بشعلاني كونكت`
            : `Buy ${product?.name} from ${currentSubcategory} on Bechaalany Connect`),
        og: { image: product?.full_path?.image || generalData?.settings?.full_path?.logo, type: 'product' },
      }}
    />
  );

  // No error, but nothing to sell — this is the real "Coming Soon" case.
  if (!selectedAmount) {
    return (
      <PageLayout className="flex flex-col min-h-screen px-0 md:px-0 py-0 bg-white dark:bg-background-dark">
        {seoHead}
        <div className="w-full px-4 md:px-12 pt-6 pb-2">
          <Breadcrumb items={breadcrumbItems} />
        </div>
        <CatalogEmpty name={product?.name} />
      </PageLayout>
    );
  }

  // Coin Recharge products: the customer types the real number of coins
  // (`quantity`). `price` is the price of `unitAmount` coins (e.g. $0.13 per 1,000),
  // so the total is prorated and rounded UP to the cent — the exact formula
  // ProductsVariation::coinTotal() charges server-side.
  const isCoin = product?.product_type_id === PRODUCT_TYPE_COIN;
  // Social Media Services (1xpanel) use the same engine: `price` is per
  // `unitAmount` (1,000) followers/views/…, the customer types the real quantity,
  // and the link they want it delivered to — like the panel's own order form.
  const isSocial = product?.product_type_id === PRODUCT_TYPE_SOCIAL;
  const isProrated = isCoin || isSocial;
  const pricingUnit = selectedAmount.unitAmount && selectedAmount.unitAmount > 0 ? selectedAmount.unitAmount : 1;
  // Supplier sells this one unit at a time — no stepper, and the order is pinned
  // to 1 regardless of any stale quantity state.
  // A coin product can also hold fixed quotas (is_custom_amount false): sold as one, no
  // typed amount. Social services always type a quantity. `isProrated` stays product-level
  // on purpose: it must mirror OrderPlacement::totalFor(), which charges a fixed quota
  // through the same per-unit formula with a quantity of 1.
  const showCounter = isSocial || (isCoin && selectedAmount.isCustomAmount);
  const qtyLocked = (!isProrated || !showCounter) && selectedAmount.maxQty === 1;
  const selectedProductVariation = productVariations.find((variation) => variation.id === selectedAmount?.id);
  // null = the typed amount cannot be bought; the reason is shown under the field.
  const customTotal = amountSpec
    ? amountTotal(amountSpec.range, selectedProductVariation?.amount_prices, recipientFields[amountSpec.key] ?? '')
    : null;
  const total = amountSpec
    ? customTotal ?? 0
    : isProrated
    ? Math.ceil(Number(((selectedAmount.price * quantity) / pricingUnit * 1000).toFixed(6))) / 1000
    // Rounded to the cent like the server's total: 0.07 * 3 is 0.21000000000000002, which
    // told a customer holding exactly $0.21 they could not afford it.
    : Math.round(selectedAmount.price * quantity * 1000) / 1000;
  const coinUnitLabel = isSocial ? '' : selectedAmount.unitLabel || (locale === 'ar' ? 'كوينز' : 'Coins');
  const withUnit = (n: number) => `${fmt(n)} ${coinUnitLabel}`.trim();
  const fmt = (n: number) => n.toLocaleString('en-US');
  // In a coin product's dropdown a counter row reads "Custom amount (2,500 - 1,000,000 Coins)";
  // a fixed quota keeps its own name.
  // Several counters on one product keep their own names, so they stay tellable apart.
  const counterRows = amounts.filter((a) => a.isCustomAmount).length;
  const customAmounts = amounts.filter((a) => amountSpecOf(productVariations.find((v) => v.id === a.id)?.input_fields));
  const amountLabel = (a: SelectedAmount) =>
    isCoin && a.isCustomAmount
      ? `${counterRows > 1 ? a.amount : locale === 'ar' ? 'مبلغ مخصص' : 'Custom amount'}${a.maxQty != null ? ` (${fmt(a.minQty)} - ${fmt(a.maxQty)} ${coinUnitLabel})` : ''}`
      : a.amount;
  const pricesHidden = Boolean(user) && !isApproved;
  // Beside each option in the list. None for a typed dollar amount, whose own price is never
  // charged, and none for an account that is not approved yet.
  const optionPrice = (a: SelectedAmount): string | null => {
    if (pricesHidden || a.price <= 0 || customAmounts.includes(a)) return null;
    if (!isProrated) return formatPrice(a.price);
    const unit = a.unitAmount && a.unitAmount > 0 ? a.unitAmount : 1;
    if ((isSocial || a.isCustomAmount) && unit > 1) return `${formatPrice(a.price)} ${locale === 'ar' ? 'لكل' : 'per'} ${fmt(unit)}`;
    // The listing card quotes the same single-unit price; the customer types how many.
    if ((isSocial || a.isCustomAmount) && a.minQty > 1) return `${formatPrice(a.price)} ${locale === 'ar' ? 'للوحدة' : 'each'}`;
    return formatPrice(Math.ceil(Number(((a.price * a.minQty) / unit * 1000).toFixed(6))) / 1000);
  };
  const pickerOptions = amounts.map((a) => ({ id: a.id, label: amountLabel(a), price: optionPrice(a) }));
  // Social services keep the list: a panel can offer dozens with long names.
  const showButtons = showVariationPicker && !isSocial && fitsAsButtons(pickerOptions);
  const optionsLabel = isSocial ? (locale === 'ar' ? 'الخدمة' : 'Service') : generalData?.settings.amount;
  // Shown live under the coin field and blocks Buy — nothing is silently clamped.
  const coinError = !showCounter
    ? undefined
    : coinInput === '' || quantity < 1
      ? (isSocial
          ? (locale === 'ar' ? 'أدخل الكمية' : 'Enter a quantity')
          : (locale === 'ar' ? 'أدخل عدد الكوينز' : 'Enter an amount'))
      : quantity < selectedAmount.minQty
        ? `${locale === 'ar' ? 'الحد الأدنى' : 'Minimum'} ${withUnit(selectedAmount.minQty)}`
        : selectedAmount.maxQty != null && quantity > selectedAmount.maxQty
          ? `${locale === 'ar' ? 'الحد الأقصى' : 'Maximum'} ${withUnit(selectedAmount.maxQty)}`
          : undefined;
  // "$2.90 per 1,000" — how the panel itself quotes these services.
  const socialRate = `$${formatAmount(selectedAmount.price)} ${locale === 'ar' ? 'لكل' : 'per'} ${fmt(pricingUnit)}`;
  const details = isSocial ? selectedAmount.details : null;
  // "Username Link", "Post Link", … from the supplier's description; the field
  // the order is delivered to (recipient_user).
  const linkLabel = locale === 'ar' ? 'الرابط' : 'Link';
  const linkHint = details?.link && !/check description/i.test(details.link) ? details.link : null;

  // Live balance from the credits store, so the check reflects any top-up approved
  // while this page was open.
  const currentBalance = creditsBalance;
  // Only meaningful once the account is verified — unverified users are blocked
  // earlier and see blurred prices anyway.
  //
  // Gated on balanceStatus === 'known': the store's balance starts at 0 before
  // /user/profile has ever resolved, so treating an unresolved fetch the same as
  // a real balance produced a false "insufficient credits" lockout on every cold
  // page load — and a permanent one if the fetch failed outright (React Query's
  // retry: 1 gives up, and nothing ever set the balance after that).
  const cannotAfford = Boolean(user) && balanceStatus === 'known' && currentBalance < total;
  const needsCredits = isApproved && cannotAfford;
  const buyLabel = isGuest
    ? (locale === 'ar' ? 'سجّل الدخول للشراء' : 'Sign in to buy')
    : generalData?.settings.buy_now_button || (locale === 'ar' ? 'اشترِ الآن' : 'Buy now');
  const whatsappNumber = generalData?.settings.whatsapp_number?.replace(/\D/g, '');
  const addCreditsLabel = locale === 'ar' ? 'إضافة رصيد' : 'Add credits';
  const balanceCheckFailed = Boolean(user) && balanceStatus === 'error';

  // Everything checkout asks for on this variation, and helpers to read/write each value.
  // Links render in their own block above the counter, so they are filtered out of the
  // generic list below.
  const inputSpecs = inputsFor(product?.product_type_id, selectedProductVariation?.input_fields);
  // Live, like the coin counter: an amount that cannot be bought blocks Buy and says why.
  const amountProblem = amountSpec ? validateInput(amountSpec, recipientFields[amountSpec.key] ?? '') : null;
  const amountError = !amountSpec
    ? undefined
    : amountProblem
      ? textFor(amountSpec, locale || 'en', generalData?.settings)[amountProblem]
      : customTotal === null
        ? (locale === 'ar' ? 'هذا المبلغ غير متوفر حاليًا، اختر مبلغًا آخر' : 'This amount is not available right now, choose another')
        : undefined;
  const formInputs = inputSpecs.filter((spec) => spec.kind !== 'link');
  const valueOf = (key: string) =>
    key === PRIMARY_USER ? recipientUser : key === PRIMARY_PHONE ? recipientPhoneNumber : recipientFields[key] ?? '';
  const setValueOf = (key: string, value: string) => {
    if (key === PRIMARY_USER) setRecipientUser(value);
    else if (key === PRIMARY_PHONE) setRecipientPhoneNumber(value);
    else setRecipientFields((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // The selected variation's description is rich HTML (CMS rich-textbox) and may be
  // empty (e.g. "<p></p>" / "&nbsp;"); only render the section when it has real content.
  const variationDescriptionHtml = selectedAmount?.description ?? '';
  const hasVariationDescription =
    variationDescriptionHtml.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, '').trim().length > 0;

  // Was one function that validated and immediately called saveOrder — a
  // single click spent credits against a hand-typed phone number or user ID
  // with nothing shown back to check first, and a typo was unrecoverable.
  // Split in two: this validates and opens ConfirmPurchaseModal; submitOrder
  // (below) is what the modal's Confirm button actually calls.
  const handleBuyNow = (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      // Carry the current page so signing in returns the customer to the product
      // they were buying instead of dumping them on the homepage, with what they entered.
      if (product) {
        savePurchaseDraft({
          productId: product.id,
          variationId: selectedAmount.id,
          quantity,
          coinInput,
          recipientUser,
          recipientPhoneNumber,
          recipientFields,
        });
      }
      router.push(`/auth/signin?callbackUrl=${encodeURIComponent(router.asPath)}`);
      return;
    }

    // Users must be identity-verified (KYC) before placing orders. The panel
    // already shows a visible notice (and disables this button) when
    // `user && !isApproved` — see the "Verification" block below — so
    // reaching this branch at all means the pending-approval case; an
    // unsubmitted/rejected user is routed to /account-verification before
    // they can even focus the button.
    if (!isApproved) {
      if (user.verification_status === 'pending') {
        setShowPendingModal(true);
      } else {
        router.push('/account-verification');
      }
      return;
    }

    // Validate required fields based on product type. Used to be a toast on
    // submit with no indication of which field was wrong until it fired;
    // these are now inline errors on the field itself.
    if (coinError) {
      setRefusedInput({ key: 'coin_amount' });
      return;
    }

    const errors: Record<string, string | undefined> = {};
    for (const spec of inputSpecs) {
      const problem = validateInput(spec, valueOf(spec.key));
      if (problem) {
        const text = textFor(spec, locale || 'en', generalData?.settings);
        errors[spec.key] = problem === 'required' ? text.required : text.invalid;
      }
    }
    setFieldErrors(errors);
    // `amountError` also covers an amount that is well formed but not on sale right now.
    const wrong = inputSpecs.find((spec) => errors[spec.key] || (spec === amountSpec && amountError));
    if (wrong) {
      setRefusedInput({ key: wrong.key });
      return;
    }

    setShowConfirmModal(true);
  };

  const submitOrder = async () => {
    setSubmitLoading(true);
    const orderPayload = {
      product_variation_id: selectedProductVariation?.id || 0,
      quantity: qtyLocked ? 1 : quantity,
      recipient_phone_number: parseLebanesePhone(recipientPhoneNumber)?.national ?? recipientPhoneNumber,
      recipient_user: recipientUser,
      // Only the extra inputs this variation actually asks for.
      recipient_fields: Object.fromEntries(
        inputSpecs.filter((spec) => !spec.key.startsWith('recipient_')).map((spec) => {
          const typed = recipientFields[spec.key] ?? '';
          const cents = spec.kind === 'amount' ? toCents(typed) : null;
          // "5." is priced here as $5 but the server refuses it: send the plain amount.
          return [spec.key, cents === null ? typed : fromCents(cents)];
        })
      ),
    };
    const identity = purchaseIdentity({
      customerId: user?.id ?? '',
      variationId: orderPayload.product_variation_id,
      quantity: orderPayload.quantity,
      specs: inputSpecs,
      valueOf,
    });
    try {
      // The same key for the same purchase until the server answers, so trying again after a
      // lost reply returns the order that was already placed instead of buying a second one.
      const { order: placedOrder, alreadyPlaced } = await saveOrder(router.locale || 'en', {
        ...orderPayload,
        idempotency_key: orderKeyFor(identity),
      });
      clearOrderKey(identity);

      if (alreadyPlaced) {
        // Not a new order: nothing was charged now, so nothing is deducted here. The real
        // balance is fetched, because the lost reply left the earlier charge out of it.
        setSubmitLoading(false);
        setShowConfirmModal(false);
        setEarlierOrder({ id: placedOrder?.id, rejected: Number(placedOrder?.statuses_id) === 2 });
        refreshUserData(true);
        refreshOrders();
        return;
      }

      showSuccess(locale === 'en' ? 'Order placed successfully!' : 'تم وضع الطلب بنجاح!');
      // Deduct amount from credits store for immediate UI feedback
      const boughtName = isolate([product?.name, selectedAmount.amount].filter(Boolean).join(' - '));
      deductFromBalance(total, {
        title: locale === 'ar' ? 'تم استلام طلبك' : 'Order placed',
        description: locale === 'ar'
          ? `${boughtName}، المجموع ${isolate(formatPrice(total))}`
          : `${boughtName}, total ${formatPrice(total)}`,
        href: placedOrder?.id ? `/account-dashboard/my-orders/${placedOrder.id}` : undefined,
      });
      // Then the real figure. It also drops a profile reply that left before the order did and
      // would put the old balance back.
      refreshUserData(true);
      // Refresh orders after successful placement
      refreshOrders();
      // Reset form fields after successful submission
      setRecipientPhoneNumber('');
      setRecipientUser('');
      setRecipientFields({});
      setQuantity(selectedAmount.minQty);
      setCoinInput(String(selectedAmount.minQty));
      setSubmitLoading(false);
      setShowConfirmModal(false);

      // A toast used to be the ONLY confirmation: no order number, no summary, and no
      // way to reach the order — and refreshOrders() does nothing unless My Orders
      // happens to be mounted. saveOrder returns the created row (OrderController
      // responds with the full Order), so route straight to its status page rather
      // than the full list; that page polls this one order while it is pending.
      if (placedOrder?.id) {
        router.push(`/account-dashboard/my-orders/${placedOrder.id}`);
      } else {
        router.push('/account-dashboard/my-orders');
      }
    } catch (error) {
      console.error('Error saving order:', error);
      setSubmitLoading(false);
      // Close the modal so the (still on-screen, page-level) error state below
      // is visible instead of stacking a toast behind the modal backdrop.
      setShowConfirmModal(false);

      // Insufficient credits gets its own message with the exact shortfall and a way
      // to act on it. Previously this whole branch rendered the raw rejection value,
      // which printed "[object Object]" on any network error.
      // No reply at all: the order may or may not have gone through. Keep the key, so pressing
      // Buy again asks about the same order, and say where to look.
      if ((error as { code?: string })?.code === 'network') {
        showError(
          locale === 'ar'
            ? 'لم يصلنا رد. قد يكون طلبك قد تم: تحقق من "طلباتي" قبل المحاولة مرة أخرى.'
            : 'We did not get a reply. Your order may have gone through: check My Orders before trying again.'
        );
        return;
      }

      // The server answered with a refusal, so nothing was placed under this key. A 401
      // (session expired) or a 429 (too many requests) never looked at the key: an earlier
      // try whose reply was lost may have placed the order, so the key is kept for the next.
      const refusedStatus = (error as { status?: number })?.status;
      if (typeof refusedStatus === 'number' && refusedStatus < 500 && refusedStatus !== 401 && refusedStatus !== 429) {
        clearOrderKey(identity);
      }

      // The server names the input it refused and says why: show that on the input itself.
      if (isApiError(error) && (error.code === 'recipient_invalid' || error.code === 'recipient_field_required')) {
        const key = String(error.data?.field ?? '');
        if (inputSpecs.some((spec) => spec.key === key)) {
          setFieldErrors((prev) => ({ ...prev, [key]: error.message }));
          setRefusedInput({ key });
        } else {
          showError(error.message);
        }
        return;
      }

      const shortfall = insufficientCreditsMessage(error, locale);

      if (shortfall) {
        setCreditShortfall(shortfall);
        showError(shortfall);
        return;
      }

      showError(toMessage(error, locale));
    }
  };

  return (
    productVariations.length > 0 ? (
      <PageLayout className="flex flex-col min-h-screen px-0 md:px-0 py-0 bg-white dark:bg-background-dark pb-24 lg:pb-0">
        {seoHead}
        <div className="w-full max-w-[1440px] mx-auto">
          {/* Breadcrumb */}
          <div className="w-full px-4 md:px-12 pt-6 pb-2">
            <Breadcrumb items={breadcrumbItems} />
          </div>
          <div className={LAYOUT}>
            <div className={LAYOUT_TITLE}>
              <h1 className="text-[1.375rem] sm:text-[1.875rem] font-bold text-app-black dark:text-white leading-tight break-words"><bdi>{product?.name}</bdi></h1>
              {!showVariationPicker && selectedAmount.amount !== product?.name && (
                <p className="mt-1 text-base sm:text-lg font-semibold text-gray-700 dark:text-gray-200"><bdi>{selectedAmount.amount}</bdi></p>
              )}
              {product?.description && (
                <p className="mt-1 text-[0.9375rem] text-gray-700 dark:text-gray-200">{product.description}</p>
              )}
            </div>

            <div className={`relative overflow-hidden rounded-xl lg:rounded-2xl ${LAYOUT_IMAGE}`}>
              <ImageWithFallback
                // A supplier's custom amount row has no picture of its own.
                src={selectedAmount.image || (amountSpec ? product?.full_path?.image ?? null : null)}
                alt=""
                className="object-cover"
                placeholderClassName="p-3 lg:p-16"
                fill
                sizes="(max-width: 1024px) 128px, 600px"
              />
            </div>

            {/* Purchase Panel */}
            <form
              id="purchase-form"
              onSubmit={handleBuyNow}
              className="w-full flex flex-col gap-4 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 sm:p-6 bg-white dark:bg-background-dark [grid-area:form]"
            >
              {showButtons && (
                <OptionPicker label={optionsLabel} options={pickerOptions} value={selectedAmount.id} onChange={setChosenId} />
              )}
              {showVariationPicker && !showButtons && (
              <div>
                <label id="amount-label" htmlFor="amount-trigger" className="block text-gray-800 dark:text-white font-semibold mb-1">{optionsLabel}</label>
                <div ref={dropdownRef} className="relative w-full">
                  <button
                    id="amount-trigger"
                    ref={dropdownTriggerRef}
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={dropdownOpen}
                    aria-controls="amount-listbox"
                    aria-labelledby="amount-label amount-value"
                    className={`w-full flex justify-between items-center box-border bg-white dark:bg-background-dark border border-gray-500 dark:border-gray-400 rounded-full px-4 py-2.5 text-[16px] font-normal uppercase text-app-red transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-app-red focus-visible:ring-offset-2 dark:focus-visible:ring-offset-background-dark ${dropdownOpen ? 'ring-2 ring-app-red' : ''} group`}
                    onClick={() => { setArrowHintDone(true); setDropdownOpen((open) => !open); }}
                    onFocus={() => setArrowHintDone(true)}
                    onKeyDown={(e) => {
                      if (!dropdownOpen && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        // The open list's document keydown listener is attached in the same
                        // flush; without this the opening ArrowDown also moves its focus.
                        e.stopPropagation();
                        setDropdownOpen(true);
                      }
                    }}
                  >
                    <span id="amount-value" className="text-start text-black dark:text-white"><bdi>{amountLabel(selectedAmount)}</bdi></span>
                    {/* The arrow: red on a tinted chip so it reads as "open me", a short
                        downward hint on first view (motion-safe only), and a rotation
                        when open. */}
                    <span
                      aria-hidden="true"
                      onAnimationEnd={() => setArrowHintDone(true)}
                      className={`ml-2 rtl:ml-0 rtl:mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-app-red/10 dark:bg-app-red/20 group-hover:bg-app-red/15 ${dropdownOpen ? 'bg-app-red/15' : ''} ${!arrowHintDone && !dropdownOpen ? 'motion-safe:animate-nudge' : ''}`}
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 22 22"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className={`transition-transform duration-200 ease-out ${dropdownOpen ? 'rotate-180' : ''}`}
                      >
                        <path d="M6 9L11 14L16 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </button>
                  {dropdownOpen && (
                    <div id="amount-listbox" role="listbox" aria-labelledby="amount-label" className="absolute left-0 right-0 mt-2 z-20 bg-white dark:bg-background-dark border border-gray-500 dark:border-gray-400 rounded-[12px] py-2 flex flex-col max-h-60 overflow-y-auto scroll-mb-28">
                      {amounts.map((amount: SelectedAmount) => (
                        <button
                          key={amount.id}
                          type="button"
                          role="option"
                          aria-selected={amount.id === selectedAmount.id}
                          className={`flex min-h-[44px] items-center justify-between gap-3 text-start px-4 py-2 text-[16px] font-normal cursor-pointer ${amount.id === selectedAmount.id ? 'bg-app-red/10 text-black dark:text-white font-bold' : 'text-black dark:text-white'} hover:bg-app-red/20 transition-all rounded-[8px]`}
                          onClick={() => { setChosenId(amount.id); setDropdownOpen(false); dropdownTriggerRef.current?.focus(); }}
                        >
                          <bdi className="uppercase">{amountLabel(amount)}</bdi>
                          {optionPrice(amount) && <bdi className="shrink-0 text-sm font-semibold text-app-red">{optionPrice(amount)}</bdi>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {/* Counters are listed after every fixed amount, so offer them in plain sight. */}
                {!amountSpec && customAmounts.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-gray-600 dark:text-gray-300">{locale === 'ar' ? 'تريد مبلغًا آخر؟' : 'Want another amount?'}</span>
                    {customAmounts.map((amount) => (
                      <button
                        key={amount.id}
                        type="button"
                        onClick={() => setChosenId(amount.id)}
                        className="press min-h-[44px] rounded-full border border-app-red px-4 py-1.5 font-semibold text-app-red hover:bg-app-red/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-app-red"
                      >
                        <bdi>{amount.amount}</bdi>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              )}

              {/* Social Media Service details — what the supplier publishes for the
                  selected service (Quality, Speed, Refill, …), like the description
                  box on the panel's own order form. An admin-written variation
                  description replaces the supplier's notes. */}
              {details && (
                <div className="rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3 text-sm">
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                    {([
                      [locale === 'ar' ? 'الجودة' : 'Quality', details.quality],
                      [locale === 'ar' ? 'السرعة' : 'Speed', details.speed],
                      [locale === 'ar' ? 'الضمان' : 'Guarantee', details.refill],
                      [locale === 'ar' ? 'وقت البدء' : 'Start time', details.start_time],
                      [locale === 'ar' ? 'الثبات' : 'Drop', details.drop],
                      [linkLabel, linkHint],
                    ] as const)
                      .filter(([, value]) => Boolean(value))
                      .map(([label, value]) => (
                        <React.Fragment key={label}>
                          <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
                          <dd className="text-gray-800 dark:text-white font-medium">{value}</dd>
                        </React.Fragment>
                      ))}
                  </dl>
                  {!hasVariationDescription && (details.notes?.length ?? 0) > 0 && (
                    <ul className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-1 text-gray-600 dark:text-gray-300">
                      {details.notes!.map((note, i) => <li key={i}>{note}</li>)}
                    </ul>
                  )}
                </div>
              )}

              {/* Link — Social Media Services are delivered to a post/profile link,
                  asked for before the quantity as on the panel's order form. */}
              {isSocial && (
                <FormField
                  label={linkHint ? `${linkLabel} (${linkHint})` : linkLabel}
                  error={fieldErrors[PRIMARY_USER]}
                >
                  <Input
                    id="recipient_user"
                    name="recipient_user"
                    type="text"
                    inputMode="url"
                    autoComplete="off"
                    dir="ltr"
                    value={recipientUser}
                    onChange={(e) => {
                      setRecipientUser(e.target.value);
                      if (fieldErrors[PRIMARY_USER]) setFieldErrors((prev) => ({ ...prev, [PRIMARY_USER]: undefined }));
                    }}
                    placeholder="https://"
                  />
                </FormField>
              )}

              {/* Typed amount — Coin Recharge (coins) and Social Media Services
                  (followers, views, …): the customer types the real number (no
                  blocks, no multiples), within the min/max. */}
              {showCounter && (
                <FormField
                  label={
                    isSocial
                      ? generalData?.settings.quantity
                      : `${locale === 'ar' ? 'مبلغ مخصص' : 'Custom Amount'} (${coinUnitLabel})`
                  }
                  error={coinError}
                  hint={[
                    isSocial ? socialRate : `${fmt(pricingUnit)} ${coinUnitLabel} = $${formatAmount(selectedAmount.price)}`,
                    selectedAmount.minQty > 1 ? `${locale === 'ar' ? 'الحد الأدنى' : 'Min'} ${fmt(selectedAmount.minQty)}` : null,
                    selectedAmount.maxQty != null ? `${locale === 'ar' ? 'الحد الأقصى' : 'Max'} ${fmt(selectedAmount.maxQty)}` : null,
                  ].filter(Boolean).join(' · ')}
                >
                  <Input
                    id="coin_amount"
                    name="coin_amount"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    invalid={Boolean(coinError)}
                    // Always grouped (10,000). Swapping to raw digits on focus changed the
                    // value under the cursor and dropped a select-all, so retyping the
                    // amount appended to it instead of replacing it.
                    value={coinInput === '' ? '' : fmt(Number(coinInput))}
                    placeholder={[
                      selectedAmount.minQty > 1 ? `${locale === 'ar' ? 'الحد الأدنى' : 'Min'} ${fmt(selectedAmount.minQty)}` : null,
                      isSocial && selectedAmount.maxQty != null ? `${locale === 'ar' ? 'الحد الأقصى' : 'Max'} ${fmt(selectedAmount.maxQty)}` : null,
                    ].filter(Boolean).join(' – ') || undefined}
                    onChange={(e) => {
                      // Accept Arabic-Indic digits too; drop separators and anything else.
                      const digits = e.target.value
                        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
                        .replace(/\D/g, '')
                        .replace(/^0+(?=\d)/, '')
                        .slice(0, 9);
                      setCoinInput(digits);
                      setQuantity(digits === '' ? 0 : parseInt(digits, 10));
                    }}
                  />
                </FormField>
              )}

              {/* Average time — the supplier's average completion time over its
                  latest orders, read-only as on the panel's order form. */}
              {isSocial && (
                <FormField
                  label={locale === 'ar' ? 'متوسط وقت التنفيذ' : 'Average time'}
                  hint={locale === 'ar'
                    ? 'يُحسب من أوقات إتمام آخر الطلبات.'
                    : 'Calculated from the completion times of the latest orders.'}
                >
                  <Input
                    id="average_time"
                    type="text"
                    // The supplier's text is English ("2 hours 24 minutes"); laid
                    // out RTL its numbers jump to the wrong end.
                    dir={details?.average_time ? 'ltr' : undefined}
                    readOnly
                    value={details?.average_time || (locale === 'ar' ? 'غير متوفر بعد' : 'Not enough data yet')}
                  />
                </FormField>
              )}

              {/* Quantity Selector — not shown for User ID or prorated (Coin Recharge /
                  Social Media) products, nor for variations the supplier only sells one of */}
              {product?.product_type_id !== PRODUCT_TYPE_USER_ID && !isProrated && !qtyLocked && (
                <div>
                  <span className="block text-gray-800 dark:text-white font-semibold mb-1">{generalData?.settings.quantity}</span>
                  <div role="group" aria-label={generalData?.settings.quantity} className="flex items-center border border-gray-500 dark:border-gray-400 rounded-full px-2 py-1 w-full bg-white dark:bg-background-dark justify-between min-w-[160px]">
                    <button
                      aria-label={locale === 'ar' ? 'إنقاص الكمية' : 'Decrease quantity'}
                      className="press w-11 h-11 flex items-center justify-center rounded-full border-none text-2xl text-black dark:text-white font-normal cursor-pointer hover:bg-app-red/10 p-0 disabled:opacity-40 disabled:cursor-not-allowed"
                      onClick={() => { setQuantityText(null); setQuantity(q => Math.max(selectedAmount.minQty, q - 1)); }}
                      disabled={quantity <= selectedAmount.minQty}
                      type="button"
                    >-</button>
                    {/* A read-only span used to sit here — reaching quantity 50
                        took 49 clicks on the + button, with no ceiling even
                        when the variation's maxQty was lower. Direct entry
                        plus a real clamp fixes both. */}
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={quantityText ?? quantity}
                      // `quantity`, the total and the confirmation are always a quantity that can
                      // be ordered; the field itself is corrected when the customer leaves it.
                      onBlur={() => setQuantityText(null)}
                      onChange={(e) => {
                        const digits = e.target.value
                          .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
                          .replace(/\D/g, '')
                          .slice(0, 6);
                        setQuantityText(digits);
                        const parsed = parseInt(digits, 10);
                        if (!Number.isFinite(parsed)) return;
                        setQuantity(Math.min(selectedAmount.maxQty ?? Infinity, Math.max(selectedAmount.minQty, parsed)));
                      }}
                      aria-label={generalData?.settings.quantity}
                      className="text-lg font-semibold w-20 h-11 rounded-md text-center bg-transparent text-black dark:text-white"
                    />
                    <button
                      aria-label={locale === 'ar' ? 'زيادة الكمية' : 'Increase quantity'}
                      className="press w-11 h-11 flex items-center justify-center rounded-full border-none text-2xl text-black dark:text-white font-normal cursor-pointer hover:bg-app-red/10 p-0 disabled:opacity-40 disabled:cursor-not-allowed"
                      onClick={() => { setQuantityText(null); setQuantity(q => Math.min(selectedAmount.maxQty ?? Infinity, q + 1)); }}
                      disabled={selectedAmount.maxQty != null && quantity >= selectedAmount.maxQty}
                      type="button"
                    >+</button>
                  </div>
                </div>
              )}

              {/* Minimum hint for non-coin variations — shown even where the stepper is
                  hidden (User ID products), since the order is then placed at the minimum. */}
              {!isProrated && !qtyLocked && selectedAmount.minQty > 1 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 -mt-2">
                  {`${locale === 'ar' ? 'الحد الأدنى للكمية:' : 'Minimum quantity:'} ${selectedAmount.minQty.toLocaleString(locale)}`}
                </p>
              )}

              {/* What checkout asks for — one field per input spec: a user ID, a phone number,
                  a WhatsApp number (Swift), or an extra input the supplier declares. Validation
                  surfaces inline via FormField, which wires aria-invalid/aria-describedby. */}
              {formInputs.map((spec) => {
                const text = textFor(spec, locale || 'en', generalData?.settings);
                const isPhoneLike = spec.kind === 'whatsapp';

                return (
                  <FormField
                    key={spec.key}
                    label={text.label}
                    error={spec.kind === 'amount' ? amountError ?? fieldErrors[spec.key] : fieldErrors[spec.key]}
                    hint={spec.kind === 'amount' && spec.range
                      ? (locale === 'ar'
                        ? `من $${spec.range.min} إلى $${spec.range.max} بمضاعفات $${spec.range.step}`
                        : `$${spec.range.min} to $${spec.range.max}, in steps of $${spec.range.step}`)
                      : undefined}
                  >
                    {spec.kind === 'select' ? (
                      <select
                        id={spec.key}
                        name={spec.key}
                        value={valueOf(spec.key)}
                        onChange={(e) => setValueOf(spec.key, e.target.value)}
                        className={`w-full rounded-xl border bg-white dark:bg-gray-800 px-4 py-3 text-black dark:text-white focus:outline-none focus:ring-2 ${fieldTone(Boolean(fieldErrors[spec.key]))}`}
                      >
                        <option value="" />
                        {(spec.options ?? []).map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label[locale === 'ar' ? 'ar' : 'en'] ?? option.label.en ?? option.value}
                          </option>
                        ))}
                      </select>
                    ) : spec.kind === 'amount' && spec.range ? (
                      <AmountStepper
                        id={spec.key}
                        value={valueOf(spec.key)}
                        onChange={(value) => setValueOf(spec.key, value)}
                        range={spec.range}
                        locale={locale}
                      />
                    ) : spec.kind === 'phone' ? (
                      <LebanesePhoneInput
                        id={spec.key}
                        name={spec.key}
                        value={valueOf(spec.key)}
                        onChange={(value) => setValueOf(spec.key, value)}
                        placeholder={text.placeholder}
                        locale={locale}
                      />
                    ) : (
                      <Input
                        id={spec.key}
                        name={spec.key}
                        type={isPhoneLike ? 'tel' : 'text'}
                        inputMode={spec.kind === 'number' ? 'numeric' : isPhoneLike ? 'tel' : undefined}
                        autoComplete={isPhoneLike ? 'tel' : 'off'}
                        dir={isPhoneLike ? 'ltr' : undefined}
                        value={valueOf(spec.key)}
                        onChange={(e) => setValueOf(spec.key, e.target.value)}
                        className={isPhoneLike ? 'text-start' : undefined}
                        placeholder={text.placeholder}
                      />
                    )}
                  </FormField>
                );
              })}

              {/* Total — blurred until the account's identity is verified */}
              <div className="flex justify-between items-center bg-app-red/5 rounded-xl px-4 py-3 mt-1">
                <span className="text-black dark:text-white text-base font-semibold">{generalData?.settings.total}</span>
                <span className={`text-2xl font-extrabold text-app-red ${user && !isApproved ? 'filter blur-[6px] select-none' : ''}`}>${formatAmount(total)}</span>
              </div>

              {/*
                Insufficient-credits warning, shown BEFORE the user tries to buy.

                creditsService.hasSufficientBalance() has existed since the credits
                feature was written and was never called anywhere, so the only feedback
                was a red toast after a rejected request — English-only, with no balance,
                no shortfall and no route to topping up.
              */}
              {needsCredits && (
                <div className="rounded-xl border border-app-red/40 bg-app-red/5 px-4 py-3 text-sm">
                  <p className="text-app-red font-semibold mb-1">
                    {locale === 'en'
                      ? `Not enough credits. You need ${formatPrice(total - currentBalance)} more.`
                      : `رصيدك غير كافٍ. تحتاج إلى ${isolate(formatPrice(total - currentBalance))} إضافية.`}
                  </p>
                  <p className="text-gray-600 dark:text-gray-300">
                    {locale === 'en'
                      ? `Your balance: ${formatPrice(currentBalance)}`
                      : `رصيدك: ${isolate(formatPrice(currentBalance))}`}
                  </p>
                </div>
              )}

              {/* Balance couldn't be checked (profile fetch failed) — do not block
                  the purchase on it; the server re-checks the real balance under a
                  row lock when the order is submitted regardless. */}
              {isApproved && balanceCheckFailed && (
                <div className="rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-3 text-sm">
                  <p className="text-gray-600 dark:text-gray-300">
                    {locale === 'en'
                      ? "We couldn't check your balance. You can still try to buy: we check your balance when you submit."
                      : 'تعذر التحقق من رصيدك. يمكنك المحاولة على أي حال، وسنتحقق من رصيدك عند الإرسال.'}
                  </p>
                </div>
              )}

              {/* Server-side rejection, kept on screen after the toast fades. */}
              {creditShortfall && !cannotAfford && (
                <div className="rounded-xl border border-app-red/40 bg-app-red/5 px-4 py-3 text-sm">
                  <p className="text-app-red font-semibold mb-2">{creditShortfall}</p>
                  <button
                    type="button"
                    onClick={() => router.push('/account-dashboard/add-credits')}
                    className="underline font-semibold text-app-red"
                  >
                    {locale === 'en' ? 'Add credits' : 'إضافة رصيد'}
                  </button>
                </div>
              )}

              {/*
                Verification gate, shown BEFORE the click rather than only after.
                Prices were already blurred for an unapproved user, but the CTA
                stayed enabled — clicking it was the only way to discover you
                needed to verify first (PendingApprovalModal / a redirect).
              */}
              {user && !isApproved && (
                <div className="rounded-xl border border-app-red/40 bg-app-red/5 px-4 py-3 text-sm">
                  <p className="text-app-red font-semibold">
                    {user.verification_status === 'pending'
                      ? (locale === 'en'
                          ? 'Your account is pending verification. You can browse, but purchases are locked until it is approved.'
                          : 'حسابك قيد التحقق. يمكنك التصفح، لكن الشراء مقفل حتى تتم الموافقة.')
                      : (locale === 'en'
                          ? 'Verify your identity to unlock purchases.'
                          : 'تحقق من هويتك لفتح إمكانية الشراء.')}
                  </p>
                  {user.verification_status !== 'pending' && (
                    <button
                      type="button"
                      onClick={() => router.push('/account-verification')}
                      className="underline font-semibold text-app-red mt-1"
                    >
                      {locale === 'en' ? 'Verify now' : 'تحقق الآن'}
                    </button>
                  )}
                </div>
              )}

              {/* Buy Button.
                  `loading` keeps the button's own width and label in place
                  (as `invisible`, not removed) instead of swapping the whole
                  CTA for a bare spinner — that used to make the button vanish
                  and reflow the page on submit. */}
              <div ref={mainButtonRef}>
                {needsCredits ? (
                  <Button href="/account-dashboard/add-credits" size="lg" fullWidth>{addCreditsLabel}</Button>
                ) : (
                  <Button type="submit" loading={submitLoading} size="lg" fullWidth>
                    {buyLabel}
                  </Button>
                )}
              </div>
              {whatsappNumber && (
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-my-2 flex min-h-[44px] flex-wrap items-center justify-center gap-x-1.5 rounded-lg text-sm text-gray-700 dark:text-gray-200"
                >
                  {locale === 'ar' ? 'تحتاج مساعدة؟' : 'Need help?'}
                  <span className="font-semibold underline underline-offset-4">
                    {locale === 'ar' ? 'تواصل معنا عبر واتساب' : 'Chat with us on WhatsApp'}
                  </span>
                </a>
              )}
            </form>

            {/* Variation Description (rich HTML) */}
            {hasVariationDescription && (
              <section className="w-full min-w-0 [grid-area:desc]">
                <h2 className="mb-3 text-xl font-bold text-app-black dark:text-white">
                  {locale === 'ar' ? 'الوصف' : 'Description'}
                </h2>
                <SafeHtml
                  className="text-gray-700 dark:text-white leading-relaxed break-words [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-app-red [&_a]:underline [&_h1]:font-bold [&_h2]:font-bold rtl:[&_ul]:pr-6 rtl:[&_ul]:pl-0 rtl:[&_ol]:pr-6 rtl:[&_ol]:pl-0"
                  html={variationDescriptionHtml}
                />
              </section>
            )}
          </div>

          {/* Related Products */}
          {
            relatedProducts.length > 0 && (
              <section className="w-full px-4 md:px-12 pt-6 pb-8">
                <h2 className="mb-4 text-[1.375rem] sm:text-[1.625rem] font-bold text-app-black dark:text-white">{generalData?.settings.related_products}</h2>
                <div className="grid fit-cols-2 sm:fit-cols-3 lg:fit-cols-4 gap-4">
                  {relatedProducts.map((prod) => (
                    <Card
                      key={prod.id}
                      id={prod.id.toString()}
                      title={prod.name}
                      image={prod.full_path.image}
                      // A related product can live in another category.
                      href={productHref(prod)}
                      price={prod}
                    />
                  ))}
                </div>
              </section>
            )}
        </div>

        <PendingApprovalModal
          isOpen={showPendingModal}
          onClose={() => setShowPendingModal(false)}
          locale={router.locale || 'en'}
        />

        <OrderAlreadyPlacedModal
          isOpen={earlierOrder !== null}
          onClose={() => setEarlierOrder(null)}
          onBuyAnother={() => {
            setEarlierOrder(null);
            // The page itself says so, with a way to add credits, when the balance is too low.
            if (!cannotAfford) setShowConfirmModal(true);
          }}
          orderId={earlierOrder?.id}
          rejected={earlierOrder?.rejected}
          locale={router.locale || 'en'}
        />

        <ConfirmPurchaseModal
          isOpen={showConfirmModal}
          onClose={() => !submitLoading && setShowConfirmModal(false)}
          onConfirm={submitOrder}
          loading={submitLoading}
          locale={router.locale || 'en'}
          productName={product?.name || ''}
          variationName={selectedAmount.amount}
          recipientLines={inputSpecs
            .map((spec) => ({
              label: textFor(spec, locale || 'en', generalData?.settings).label,
              value: spec.kind === 'phone' ? (parseLebanesePhone(valueOf(spec.key))?.display ?? valueOf(spec.key).trim()) : spec.kind === 'amount' ? `$${valueOf(spec.key).trim()}` : valueOf(spec.key).trim(),
              ltr: spec.kind === 'amount' || spec.kind === 'phone' || spec.kind === 'whatsapp',
            }))
            .filter((line) => line.value !== '')}
          quantity={qtyLocked ? 1 : quantity}
          unitPrice={selectedAmount.price}
          hideQuantity={Boolean(amountSpec)}
          coinLabel={showCounter ? withUnit(quantity) : undefined}
          coinRate={isSocial ? socialRate : showCounter ? `${fmt(pricingUnit)} ${coinUnitLabel} = $${formatAmount(selectedAmount.price)}` : undefined}
          total={total}
          currentBalance={balanceStatus === 'known' ? currentBalance : null}
        />

        {/* Sticky mobile Buy bar — keeps the CTA in view while scrolling, and leaves while the
            form's own button is on screen, which it used to cover.
            Was its own <button> that read `submitLoading` independently of
            the desktop CTA's <Button loading> swap — the desktop button
            would vanish behind a spinner while this one stayed put with no
            loading indication at all. Both now render the same Button. */}
        <div
          className={clsx(
            'transition-[transform,visibility] duration-200 motion-reduce:transition-none',
            mainButtonInView && 'invisible translate-y-full',
            'lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-background-dark border-t border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-2px_8px_rgba(0,0,0,0.06)]'
          )}
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
        >
          <div className="flex flex-col leading-tight">
            <span className="text-xs text-gray-600 dark:text-gray-300">{generalData?.settings.total}</span>
            <span className={`text-lg font-extrabold text-app-red ${pricesHidden ? 'filter blur-[6px] select-none' : ''}`}>{formatPrice(total)}</span>
            {needsCredits && (
              <span className="text-xs text-gray-700 dark:text-gray-200">
                {locale === 'ar'
                  ? `تحتاج إلى ${isolate(formatPrice(total - currentBalance))} إضافية`
                  : `You need ${formatPrice(total - currentBalance)} more`}
              </span>
            )}
          </div>
          {needsCredits ? (
            <Button href="/account-dashboard/add-credits" className="min-h-[44px] min-w-0 !whitespace-normal">{addCreditsLabel}</Button>
          ) : (
            <Button type="submit" form="purchase-form" loading={submitLoading} className="min-h-[44px] min-w-0 !whitespace-normal">
              {buyLabel}
            </Button>
          )}
        </div>
      </PageLayout>
    ) : (
      <PageLayout className="flex flex-col min-h-screen px-0 md:px-0 py-0 bg-white dark:bg-background-dark">
        <CatalogEmpty name={product?.name} />
      </PageLayout>
    )
  );
};

export default ProductPage;

export const getServerSideProps: GetServerSideProps = async (context) => {
  const { category, subcategory, productId } = context.params ?? {};
  const result = await loadCatalog<ProductData>(context, catalogKey(category, subcategory, productId));
  return result.status === 'not-found' ? { notFound: true } : { props: result.props };
};
