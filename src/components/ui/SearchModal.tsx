import { searchProducts } from '@/services/api.service';
import { useCatalogAudienceKey } from '@/hooks/use-catalog-audience-key';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';

interface Product {
    id: number;
    slug: string;
    name: string;
    full_path: {
        image: string | null;
    }

    subcategory: {
        slug: string;
        title: string;
        category: {
            slug: string;
            title: string;
        }
    }
}

const MAX_RESULTS = 6;
// The API requires at least 2 characters (a 1-character term matched most of the
// catalogue), so a shorter term shows nothing rather than a validation error.
const MIN_CHARACTERS = 2;

const productHref = (product: Product) => {
    const category = product.subcategory?.category?.slug;
    const subcategory = product.subcategory?.slug;
    return category && subcategory && product.slug
        ? `/categories/${category}/${subcategory}/${product.slug}`
        : `/products/coming-soon?product=${encodeURIComponent(product.slug || String(product.id))}`;
};

/** Mounted only while open; see header.tsx. */
function SearchModal({ onClose }: { onClose: () => void }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const router = useRouter();
    const { locale = 'en' } = router;
    const audienceKey = useCatalogAudienceKey();
    const panelRef = useRef<HTMLDivElement>(null);
    const isArabic = locale === 'ar';
    const term = searchTerm.trim();
    const searchable = term.length >= MIN_CHARACTERS;

    useFocusTrap(panelRef, true, onClose);

    // Debounce search
    useEffect(() => {
        setFailed(false);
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
                .then((data: Product[]) => { if (current) setResults(data); })
                .catch(() => { if (current) setFailed(true); })
                .finally(() => { if (current) setLoading(false); });
        }, 400);
        return () => {
            current = false;
            clearTimeout(handler);
        };
    }, [term, searchable, audienceKey, locale]);

    const openResultsPage = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!searchable) return;
        onClose();
        router.push(`/search?name=${encodeURIComponent(term)}`);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black bg-opacity-40"
            style={{ backdropFilter: 'blur(2px)' }}
            onMouseDown={onClose}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={isArabic ? 'البحث عن المنتجات' : 'Search products'}
                className="bg-white dark:bg-background-dark w-full max-w-lg mx-4 mt-20 rounded-lg shadow-lg p-6"
                onMouseDown={e => e.stopPropagation()}
            >
                <form role="search" onSubmit={openResultsPage}>
                    <input
                        type="search"
                        enterKeyHint="search"
                        className="w-full p-2 border border-gray-300 rounded mb-4 focus:outline-none focus:ring-2 focus:ring-app-red dark:bg-background-dark"
                        placeholder={isArabic ? 'ابحث عن منتجات...' : 'Search products...'}
                        aria-label={isArabic ? 'ابحث عن منتجات' : 'Search products'}
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </form>
                <div aria-live="polite">
                    {loading && <div className="text-center text-gray-600 dark:text-gray-300">{isArabic ? 'جاري التحميل...' : 'Loading...'}</div>}
                    {failed && (
                        <div className="text-center text-red-600 dark:text-red-400" role="alert">
                            {isArabic ? 'تعذر تحميل نتائج البحث. حاول مرة أخرى.' : 'We could not load the results. Please try again.'}
                        </div>
                    )}
                    {!loading && !failed && searchable && results.length === 0 && (
                        <div className="text-center text-gray-600 dark:text-gray-300">{isArabic ? 'لا توجد نتائج.' : 'No results found.'}</div>
                    )}
                </div>
                {!loading && !failed && searchable && results.length > 0 && (
                    <>
                        <ul className="max-h-64 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                            {results.slice(0, MAX_RESULTS).map(product => (
                                <li key={product.id}>
                                    <Link
                                        href={productHref(product)}
                                        onClick={onClose}
                                        className="block py-2 px-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                                    >
                                        <bdi>{product.name}</bdi>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        {results.length > MAX_RESULTS && (
                            <button
                                type="button"
                                className="mt-4 w-full bg-app-red text-white py-2 rounded hover:bg-app-red-hover transition"
                                onClick={() => openResultsPage()}
                            >
                                {isArabic ? 'عرض الكل' : 'View All'}
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default SearchModal;
