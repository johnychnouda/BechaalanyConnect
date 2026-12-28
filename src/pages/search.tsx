import { searchProducts } from '@/services/api.service';
import { useCatalogAudienceKey } from '@/hooks/use-catalog-audience-key';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import ImageWithFallback from '@/components/ui/image-with-fallback';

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

const SearchPage = () => {
    const router = useRouter();
    const audienceKey = useCatalogAudienceKey();
    const { name: searchTerm } = router.query;
    const [results, setResults] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);
    const locale = router.locale;

    useEffect(() => {
        // The API requires at least 2 characters (a 1-character term matched most of
        // the catalogue). Guard here so a short term shows nothing rather than
        // producing a validation error the user cannot act on.
        if (!searchTerm || typeof searchTerm !== 'string' || searchTerm.trim().length < 2) {
            setResults([]);
            setError(false);
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(false);
        if (audienceKey === 'loading') return; // the catalog depends on who is signed in
        searchProducts(router.locale || 'en', searchTerm)
            .then((data: Product[]) => setResults(data))
            .catch(() => setError(true))
            .finally(() => setLoading(false));
    }, [searchTerm, router.locale, audienceKey]);

    return (
        <div className="container mx-auto px-4 py-6">
            <h1 className="text-2xl font-bold mb-4">{locale === 'ar' ? 'نتائج البحث' : 'Search Results'}</h1>
            {typeof searchTerm !== 'string' || !searchTerm ? (
                <div className="text-gray-600 dark:text-gray-300">{locale === 'ar' ? 'الرجاء إدخال مصطلح البحث.' : 'Please enter a search term.'}</div>
            ) : loading ? (
                <div className="text-gray-600 dark:text-gray-300">{locale === 'ar' ? 'جاري التحميل...' : 'Loading...'}</div>
            ) : error ? (
                <div className="text-red-600 dark:text-red-400" role="alert">{locale === 'ar' ? 'تعذر تحميل نتائج البحث. حاول مرة أخرى.' : 'We could not load the results. Please try again.'}</div>
            ) : results.length === 0 ? (
                <div className="text-gray-600 dark:text-gray-300">{locale === 'ar' ? <>لم يتم العثور على نتائج لـ «<bdi>{searchTerm}</bdi>».</> : <>No results found for “{searchTerm}”.</>}</div>
            ) : (
                <ul className="divide-y divide-gray-100 bg-white dark:bg-background-dark rounded shadow">
                    {results.map(product => (
                        <li key={product.id} className="py-3 px-4 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer">
                            {(() => {
                                const categorySlug = product?.subcategory?.category?.slug;
                                const subcategorySlug = product?.subcategory?.slug;
                                const productSlug = product?.slug;
                                const href = categorySlug && subcategorySlug && productSlug
                                    ? `/categories/${categorySlug}/${subcategorySlug}/${productSlug}`
                                    : `/products/coming-soon?product=${encodeURIComponent(productSlug || String(product.id))}`;
                                return (
                                    <Link href={href}>
                                <div className="flex items-center gap-2">
                                    <div className="relative w-[50px] h-[50px] md:w-[70px] md:h-[70px] lg:w-[100px] lg:h-[100px] aspect-square rounded overflow-hidden">
                                        <ImageWithFallback src={product.full_path?.image} alt="" fill className="object-cover" placeholderClassName="p-2" />
                                    </div>
                                    <div className="flex flex-col">
                                        <p className="text-sm font-medium"><bdi>{product.name}</bdi></p>
                                    </div>
                                </div>
                                    </Link>
                                );
                            })()}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default SearchPage;
