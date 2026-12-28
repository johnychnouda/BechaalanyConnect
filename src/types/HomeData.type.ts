import type { FromPriceFields } from '@/components/ui/from-price';

/** One banner slide. The homepage shows the texts of the first one only. */
export type BannerSwiperType = {
    id: number;
    full_path: {
        image: string | null;
        /** Absent while the API is older than this page. */
        video?: string | null;
    };
    title: string;
    subtitle: string | null;
    description: string | null;
};

export type HomepageSettingsType = {
    whatsapp_number: number;
    whatsapp_text: string;
    categories_section_title: string;
    view_all_button_label: string;
    featured_products_section_title: string;
    latest_products_section_title: string;
    whatsapp_channel_button_text: string;
    featured_products: ProductType[];
};

export type CategoryType = {
    id: number;
    slug: string;
    title: string;
    full_path: {
        image: string | null;
    };
};

export type ProductType = FromPriceFields & {
    id: number;
    slug: string;
    name: string;
    full_path: {
        image: string | null;
    };
    subcategory: {
        slug: string;
        title: string;
        category: {
            slug: string;
            title: string;
        }
    }
};

/** Absent while the API is older than this page. */
export type PaymentMethodType = { title: string; image: string | null };

export type HomepageDataType = {
    bannerSwiper: BannerSwiperType[];
    homepageSettings: HomepageSettingsType;
    categories: CategoryType[];
    latest_products: ProductType[];
    payment_methods?: PaymentMethodType[];
    seo?: {
        title?: string | null;
        description?: string | null;
        keywords?: string | null;
        canonical_url?: string | null;
        meta_robots?: string | null;
        og?: {
            title?: string | null;
            description?: string | null;
            image?: string | null;
            url?: string | null;
            type?: string | null;
        } | null;
    } | null;
};