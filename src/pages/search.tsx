import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { searchProducts } from '@/services/api.service';
import { useCatalogAudienceKey } from '@/hooks/use-catalog-audience-key';
import { useGlobalContext } from '@/context/GlobalContext';
import ImageWithFallback from '@/components/ui/image-with-fallback';
import SearchResultText, { type SearchProduct } from '@/components/ui/search-result-text';
import { Button } from '@/components/ui/primitives/Button';
import { EmptyState } from '@/components/ui/primitives/EmptyState';
import { ErrorState } from '@/components/ui/primitives/ErrorState';
import { Input } from '@/components/ui/primitives/Input';
import { SkeletonRow } from '@/components/ui/primitives/Skeleton';
import { toMessage } from '@/utils/error-message';
import { productHref } from '@/utils/product-href';

/** The most the API returns for one search. */
const MAX_RESULTS = 50;
const MIN_CHARACTERS = 2;

export default function SearchPage() {
  const router = useRouter();
  const { locale = 'en' } = router;
  const isArabic = locale === 'ar';
  const audienceKey = useCatalogAudienceKey();
  const { generalData } = useGlobalContext();

  const term = typeof router.query.name === 'string' ? router.query.name.trim() : '';
  const searchable = term.length >= MIN_CHARACTERS;
  const [typed, setTyped] = useState('');
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => setTyped(term), [term]);

  useEffect(() => {
    setError(null);
    if (!searchable) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    if (audienceKey === 'loading') return; // the catalog depends on who is signed in
    let current = true;
    searchProducts(locale, term, MAX_RESULTS)
      .then((data: SearchProduct[]) => current && setResults(data))
      .catch((err) => current && setError(err))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [term, searchable, locale, audienceKey, attempt]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = typed.trim();
    if (next.length >= MIN_CHARACTERS) router.push(`/search?name=${encodeURIComponent(next)}`);
  };

  const whatsapp = String(generalData?.settings?.whatsapp_number ?? '').replace(/\D/g, '');

  return (
    <div className="container site-width md:max-lg:px-4 py-6">
      <h1 className="text-2xl font-bold mb-4 dark:text-white">{isArabic ? 'نتائج البحث' : 'Search results'}</h1>

      <form role="search" onSubmit={submit} className="mb-6 flex max-w-xl gap-2">
        <Input
          type="search"
          enterKeyHint="search"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          aria-label={isArabic ? 'ابحث عن منتجات' : 'Search products'}
          placeholder={isArabic ? 'اسم المنتج أو الفئة' : 'Product or category name'}
        />
        <Button type="submit" className="min-h-[44px]">{isArabic ? 'بحث' : 'Search'}</Button>
      </form>

      {!searchable ? (
        <p className="text-gray-600 dark:text-gray-300">
          {isArabic ? 'اكتب حرفين على الأقل للبحث.' : 'Type at least 2 characters to search.'}
        </p>
      ) : loading ? (
        <div className="flex flex-col gap-3" role="status" aria-label={isArabic ? 'جارٍ البحث' : 'Searching'}>
          {[0, 1, 2].map((i) => <SkeletonRow key={i} />)}
        </div>
      ) : error ? (
        <ErrorState message={toMessage(error, locale)} onRetry={retry} />
      ) : results.length === 0 ? (
        <EmptyState
          icon={<MagnifyingGlassIcon className="w-10 h-10" />}
          title={isArabic ? `لا توجد نتائج لـ «${term}»` : `No results for “${term}”`}
          description={isArabic
            ? 'جرّب كلمة أقصر، أو تصفح الفئات.'
            : 'Try a shorter word, or browse the categories.'}
          action={{ label: isArabic ? 'تصفح الفئات' : 'Browse categories', href: '/categories' }}
        >
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-[44px] items-center font-semibold text-app-red underline"
            >
              {isArabic ? 'اسألنا على واتساب' : 'Ask us on WhatsApp'}
            </a>
          )}
        </EmptyState>
      ) : (
        <>
          <p role="status" className="mb-3 text-sm text-gray-600 dark:text-gray-300">
            {results.length >= MAX_RESULTS
              ? isArabic
                ? `نعرض أول ${MAX_RESULTS} نتيجة. أضف كلمة لتضييق البحث.`
                : `Showing the first ${MAX_RESULTS} results. Add a word to narrow the search.`
              : isArabic
                ? `عدد النتائج: ${results.length}`
                : `${results.length} ${results.length === 1 ? 'result' : 'results'}`}
          </p>
          <ul className="divide-y divide-gray-200 dark:divide-gray-700 rounded border border-gray-200 dark:border-gray-700">
            {results.map((product) => (
              <li key={product.id}>
                <Link href={productHref(product)} className="flex items-center gap-4 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-800">
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded md:h-20 md:w-20">
                    <ImageWithFallback src={product.full_path?.image} alt="" fill sizes="80px" className="object-cover" placeholderClassName="p-2" />
                  </span>
                  <SearchResultText product={product} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
