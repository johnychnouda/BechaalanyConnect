import { searchProducts } from '@/services/api.service';
import { useCatalogAudienceKey } from '@/hooks/use-catalog-audience-key';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import SearchResultText, { type SearchProduct } from '@/components/ui/search-result-text';
import { productHref } from '@/utils/product-href';
import { toMessage } from '@/utils/error-message';

const MAX_RESULTS = 6;
// The API requires at least 2 characters (a 1-character term matched most of the
// catalogue), so a shorter term shows nothing rather than a validation error.
const MIN_CHARACTERS = 2;

/** Mounted while open, and for the moment it takes to fade out; see header.tsx. */
function SearchModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<SearchProduct[]>([]);
    const [loading, setLoading] = useState(false);
    const [failure, setFailure] = useState<unknown>(null);
    const failed = failure !== null;
    const [attempt, setAttempt] = useState(0);
    const router = useRouter();
    const { locale = 'en' } = router;
    const audienceKey = useCatalogAudienceKey();
    const panelRef = useRef<HTMLDivElement>(null);
    const isArabic = locale === 'ar';
    const term = searchTerm.trim();
    const searchable = term.length >= MIN_CHARACTERS;

    useFocusTrap(panelRef, isOpen, onClose);

    // Debounce search
    useEffect(() => {
        setFailure(null);
        if (!searchable) {
            setResults([]);
            setLoading(false);
            return;
        }
        setLoading(true);
        if (audienceKey === 'loading') return;
        let current = true;
        const handler = setTimeout(() => {
            searchProducts(locale, term)
                .then((data: SearchProduct[]) => { if (current) setResults(data); })
                .catch((err) => { if (current) setFailure(err); })
                .finally(() => { if (current) setLoading(false); });
        }, 400);
        return () => {
            current = false;
            clearTimeout(handler);
        };
    }, [term, searchable, audienceKey, locale, attempt]);

    const openResultsPage = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!searchable) return;
        onClose();
        router.push(`/search?name=${encodeURIComponent(term)}`);
    };

    return (
        <div
            className="overlay-fade fixed inset-0 z-50 flex items-start justify-center bg-black bg-opacity-40"
            style={{ backdropFilter: 'blur(2px)' }}
            onMouseDown={onClose}
            {...(isOpen ? {} : { 'data-closing': '', inert: '' as unknown as boolean })}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={isArabic ? 'البحث عن المنتجات' : 'Search products'}
                className="overlay-panel bg-white dark:bg-background-dark w-full max-w-lg mx-4 mt-20 rounded-lg shadow-lg p-6"
                onMouseDown={e => e.stopPropagation()}
            >
                <form role="search" onSubmit={openResultsPage}>
                    <input
                        type="search"
                        enterKeyHint="search"
                        className="w-full min-h-[44px] p-2 border border-gray-500 dark:border-gray-400 rounded placeholder:text-gray-500 dark:placeholder:text-gray-400 dark:text-white mb-4 focus:outline-none focus:ring-2 focus:ring-gray-700 dark:focus:ring-gray-200 dark:bg-background-dark"
                        placeholder={isArabic ? 'ابحث عن منتجات...' : 'Search products...'}
                        aria-label={isArabic ? 'ابحث عن منتجات' : 'Search products'}
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </form>
                <div aria-live="polite">
                    {/* Seen only when there is nothing to show yet; otherwise the old results stay, dimmed. */}
                    {loading && <div className={results.length > 0 ? 'sr-only' : 'text-center text-gray-600 dark:text-gray-300'}>{isArabic ? 'جاري التحميل...' : 'Loading...'}</div>}
                    {failed && (
                        <div className="text-center text-red-600 dark:text-red-400" role="alert">
                            <p>{toMessage(failure, locale)}</p>
                            <button type="button" onClick={() => setAttempt(n => n + 1)} className="min-h-[44px] px-4 font-semibold underline">
                                {isArabic ? 'إعادة المحاولة' : 'Try again'}
                            </button>
                        </div>
                    )}
                    {!loading && !failed && searchable && results.length === 0 && (
                        <div className="text-center text-gray-600 dark:text-gray-300">
                            <p>{isArabic ? 'لا توجد نتائج. جرّب كلمة أقصر.' : 'No results. Try a shorter word.'}</p>
                            <Link href="/categories" onClick={onClose} className="inline-flex min-h-[44px] items-center font-semibold text-app-red underline">
                                {isArabic ? 'تصفح الفئات' : 'Browse categories'}
                            </Link>
                        </div>
                    )}
                </div>
                {!failed && searchable && results.length > 0 && (
                    <div aria-busy={loading} className={`transition-opacity duration-150 ${loading ? 'opacity-50' : ''}`}>
                        <ul className="max-h-[50vh] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                            {results.slice(0, MAX_RESULTS).map(product => (
                                <li key={product.id}>
                                    <Link
                                        href={productHref(product)}
                                        onClick={onClose}
                                        className="block py-2 px-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                                    >
                                        <SearchResultText product={product} />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        {results.length > MAX_RESULTS && (
                            <button
                                type="button"
                                className="press mt-4 w-full min-h-[44px] bg-app-red text-white py-2 rounded hover:bg-app-red-hover"
                                onClick={() => openResultsPage()}
                            >
                                {isArabic ? 'عرض كل النتائج' : 'View all results'}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default SearchModal;
