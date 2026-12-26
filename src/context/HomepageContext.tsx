import React, { createContext, useContext, ReactNode } from "react";
import { useRouter } from "next/router";
import { fetchHomePageData } from "@/services/api.service";
import { HomepageDataType } from "@/types/HomeData.type";
import { useCatalogData, type CatalogProps } from "@/hooks/use-catalog-data";

export type HomepageContextType = {
    homepageData: HomepageDataType | null;
    /** Non-null when the /home fetch failed. index.tsx renders an error state
     *  instead of spinning on <PageLoader /> forever. */
    homepageError: unknown;
    reload: () => void;
};

const HomepageContext = createContext<HomepageContextType | undefined>(undefined);

export const HomepageProvider = ({ children, ssr }: { children: ReactNode } & CatalogProps<HomepageDataType>) => {
    const { locale } = useRouter();
    const { data, error, reload } = useCatalogData(
        ssr,
        locale ? `/${locale}/home` : '',
        () => fetchHomePageData(locale || 'en')
    );

    return (
        <HomepageContext.Provider value={{ homepageData: data, homepageError: error, reload }}>
            {children}
        </HomepageContext.Provider>
    );
};

export const useHomepageContext = () => {
    const context = useContext(HomepageContext);
    if (!context) {
        throw new Error("useHomepageContext must be used within a HomepageProvider");
    }
    return context;
};
