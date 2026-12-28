/**
 * The browser-tab title of every page, and whether search engines may list it. Pages that
 * know better (a product, a category, a CMS page) override the title through <SeoHead>.
 * Keyed by route pattern, so a page added without a line here still gets the site name.
 */
interface PageSeo {
  en: string;
  ar: string;
  /** Personal, transient or empty pages. */
  noindex?: boolean;
}

export const SITE_NAME = { en: 'Bechaalany Connect', ar: 'بشعلاني كونكت' } as const;

const PAGES: Record<string, PageSeo> = {
  '/categories': { en: 'Categories', ar: 'الفئات' },
  '/categories/[category]': { en: 'Categories', ar: 'الفئات' },
  '/categories/[category]/[subcategory]': { en: 'Categories', ar: 'الفئات' },
  '/categories/[category]/[subcategory]/[productId]': { en: 'Product', ar: 'المنتج' },
  '/about-us': { en: 'About Us', ar: 'من نحن' },
  '/contact-us': { en: 'Contact Us', ar: 'اتصل بنا' },
  '/terms': { en: 'Terms and Conditions', ar: 'الشروط والأحكام' },
  '/privacy': { en: 'Privacy Policy', ar: 'سياسة الخصوصية' },
  '/search': { en: 'Search', ar: 'بحث', noindex: true },
  '/products/coming-soon': { en: 'Coming Soon', ar: 'قريباً', noindex: true },
  '/auth/signup': { en: 'Sign Up', ar: 'إنشاء حساب' },
  '/auth/signin': { en: 'Sign In', ar: 'تسجيل الدخول', noindex: true },
  '/auth/two-factor': { en: 'Two-Factor Sign In', ar: 'التحقق بخطوتين', noindex: true },
  '/auth/forgot-password': { en: 'Forgot Password', ar: 'نسيت كلمة المرور', noindex: true },
  '/auth/error': { en: 'Sign-In Problem', ar: 'مشكلة في تسجيل الدخول', noindex: true },
  '/reset-password/[email]/[token]': { en: 'Reset Password', ar: 'إعادة تعيين كلمة المرور', noindex: true },
  '/email-verification/[email]/[token]': { en: 'Verify Your Email', ar: 'تأكيد البريد الإلكتروني', noindex: true },
  '/account-verification': { en: 'Account Verification', ar: 'توثيق الحساب', noindex: true },
  '/profile': { en: 'My Account', ar: 'حسابي', noindex: true },
  '/account-dashboard': { en: 'My Account', ar: 'حسابي', noindex: true },
  '/account-dashboard/my-orders': { en: 'My Orders', ar: 'طلباتي', noindex: true },
  '/account-dashboard/my-orders/[id]': { en: 'Order Details', ar: 'تفاصيل الطلب', noindex: true },
  '/account-dashboard/my-payments': { en: 'My Payments', ar: 'مدفوعاتي', noindex: true },
  '/account-dashboard/add-credits': { en: 'Add Credits', ar: 'إضافة رصيد', noindex: true },
  '/account-dashboard/add-credits/[method]': { en: 'Add Credits', ar: 'إضافة رصيد', noindex: true },
  '/account-dashboard/account-settings': { en: 'Account Settings', ar: 'إعدادات الحساب', noindex: true },
  '/account-dashboard/notifications': { en: 'Notifications', ar: 'الإشعارات', noindex: true },
  '/account-dashboard/api-keys': { en: 'API Keys', ar: 'مفاتيح API', noindex: true },
  '/404': { en: 'Page Not Found', ar: 'الصفحة غير موجودة', noindex: true },
  '/500': { en: 'Something Went Wrong', ar: 'حدث خطأ', noindex: true },
};

export const pageSeo = (pathname: string, locale?: string) => {
  const page = PAGES[pathname];
  const lang = locale === 'ar' ? 'ar' : 'en';
  return { title: withSiteName(page?.[lang], locale), noindex: page?.noindex === true };
};

export const withSiteName = (title: string | null | undefined, locale?: string): string => {
  const site = SITE_NAME[locale === 'ar' ? 'ar' : 'en'];
  return title ? `${title} - ${site}` : site;
};
