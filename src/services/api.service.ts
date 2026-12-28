import api from '../utils/api';

/**
 * NOTE ON ERROR HANDLING
 *
 * Every function in this file used to swallow its failures — the user-data fetchers
 * returned `{orders: [], total: 0}` and the public ones returned `undefined`. Two
 * consequences:
 *
 *   - An API outage was indistinguishable from an empty account: /account-dashboard
 *     rendered "No orders found." and its entire retry UI was unreachable dead code,
 *     because the catch block it depended on never ran.
 *   - GlobalContext received `undefined` and every CMS-managed label on the site
 *     silently rendered blank.
 *
 * They now reject. Callers are responsible for showing an error state, which is the
 * only way a user can tell "you have no orders" apart from "we cannot reach the
 * server right now".
 */


export const fetchGeneralData = async (locale: string) => {
    try {
        const { data } = await api.get(`/${locale}/general`);
        return data;
    } catch (error) {
        // Rethrown: a failed fetch must not look like empty data.
        throw error;
    }
};

export const fetchHomePageData = async (locale: string) => {
    try {
        const { data } = await api.get(`/${locale}/home`);
        return data;
    } catch (error) {
        // Rethrown: a failed fetch must not look like empty data.
        throw error;
    }
};

export const fetchCategoriesData = async (locale: string) => {
    const { data } = await api.get(`/${locale}/categories`);
    return data.categories;
};

export const fetchSubCategoriesData = async (locale: string, categorySlug: string) => {
    try {
        const { data } = await api.get(`/${locale}/categories/${categorySlug}`);
        return data;
    } catch (error) {
        // Rethrown: a failed fetch must not look like empty data.
        throw error;
    }
};

export const searchProducts = async (locale: string, name: string, limit?: number) => {
    const { data } = await api.get(`/${locale}/search`, { params: { name, limit } });
    return data;
};

export const fetchProductsData = async (locale: string, categorySlug: string, subcategorySlug: string) => {
    try {
        const { data } = await api.get(`/${locale}/categories/${categorySlug}/${subcategorySlug}`);
        return data;
    } catch (error) {
        // Rethrown: a failed fetch must not look like empty data.
        throw error;
    }
};

export const fetchAboutUsData = async (locale: string) => {
    try {
        const { data } = await api.get(`/${locale}/about`);
        return data;
    } catch (error) {
        // Rethrown: a failed fetch must not look like empty data.
        throw error;
    }
};

export const fetchContactUsData = async (locale: string) => {
    try {
        const { data } = await api.get(`/${locale}/contact`);
        return data;
    } catch (error) {
        // Rethrown: a failed fetch must not look like empty data.
        throw error;
    }
};

export const fetchProductDetails = async (locale: string, category: string, subcategory: string, slug: string) => {
    try {
        const { data } = await api.get(`/${locale}/categories/${category}/${subcategory}/${slug}`);
        return data;
    } catch (error) {
        // Rethrown: a failed fetch must not look like empty data.
        throw error;
    }
};

export const submitContactForm = async (formData: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    lang?: string;
}) => {
    try {
        const { data } = await api.post('/contact-form-submit', formData);
        return data;
    } catch (error) {
        throw error;
    }
};

// The price, owner and status of the order are determined server-side
export const saveOrder = async (locale: string, orderData: {
    product_variation_id: number;
    quantity: number;
    recipient_phone_number?: string;
    recipient_user?: string;
    // Extra inputs a supplier declares for the variation, keyed by the input's key.
    recipient_fields?: Record<string, string>;
    // Makes a repeat of this request return the first order instead of buying again.
    idempotency_key?: string;
}) => {
    try {
        // Longer than the default 10 s: giving up early on a request that takes money leaves
        // the customer not knowing whether they paid.
        const { data, status } = await api.post(`/${locale}/save-order`, orderData, { timeout: 30000 });
        // 201 for a new order, 200 when this key had already placed one: nothing was charged now.
        return { order: data, alreadyPlaced: status === 200 };
    } catch (error) {
        throw error;
    }
};

export const submitKyc = async (locale: string, formData: FormData) => {
    try {
        const { data } = await api.post(`/${locale}/kyc/submit`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return data;
    } catch (error) {
        console.error('Error submitting verification documents:', error);
        throw error;
    }
};

/** `accepted` is delivered; `pending` is under review or still being delivered. */
export type ListStatus = 'accepted' | 'rejected' | 'pending';

export const fetchUserOrders = async (locale: string = 'en', page = 1, limit = 10, status?: ListStatus) => {
    try {
        // Always use locale-aware endpoint for consistency with other user endpoints
        const { data } = await api.get(`/${locale}/user/orders`, { params: { page, limit, status } });
        return data;
    } catch (error) {
        // Was: return { orders: [], total: 0 } — which made an outage render as
        // "No orders found." and left my-orders.tsx's error branch unreachable.
        throw error;
    }
};

export const fetchUserOrder = async (locale: string = 'en', id: number | string) => {
    try {
        const { data } = await api.get(`/${locale}/user/orders/${id}`);
        return data;
    } catch (error) {
        throw error;
    }
};

export interface QuotaUsage {
    quota_size: number | null;
    used: number | null;
    remaining: number | null;
    unit: string;
    percentage: number | null;
    /** completed (active) | requested (waiting for the line holder) | processing */
    status: string | null;
    purchased_at: string | null;
    refreshed_at: string | null;
}

/** Package usage for an approved usharez quota order; `usage` is null for any other order. */
export const fetchOrderUsage = async (locale: string = 'en', id: number | string): Promise<{ usage: QuotaUsage | null }> => {
    const { data } = await api.get(`/${locale}/user/orders/${id}/usage`);
    return data;
};

export const fetchUserPayments = async (locale: string = 'en', page = 1, limit = 10, status?: ListStatus) => {
  try {
    // Always use locale-aware endpoint for consistency with other user endpoints
    const { data } = await api.get(`/${locale}/user/credits`, { params: { page, limit, status } });
    return data;
  } catch (error) {
    // Was: return { credits: [], total: 0 } — see fetchUserOrders.
    throw error;
  }
};

/**
 * Every order and every payment, page by page (100 is the API's largest page). The dashboard
 * sorts and filters the two lists together, which only works when both are complete.
 */
export const fetchAccountActivity = async (locale: string = 'en') => {
  const all = async (fetchPage: typeof fetchUserOrders, key: 'orders' | 'credits') => {
    const rows = [];
    for (let page = 1, lastPage = 1; page <= lastPage; page++) {
      const data = await fetchPage(locale, page, 100);
      rows.push(...(data[key] || []));
      lastPage = data.last_page || 1;
    }
    return rows;
  };

  const [orders, payments] = await Promise.all([
    all(fetchUserOrders, 'orders'),
    all(fetchUserPayments, 'credits'),
  ]);
  return { orders, payments };
};

export const fetchCurrentUser = async (locale: string = 'en') => {
    try {
        // Always use locale-aware endpoint since Laravel now requires it for translated userTypes
        const { data } = await api.get(`/${locale}/user/profile`);
        return data;
    } catch (error) {
        console.error('Error fetching current user:', error);
        throw error;
    }
};

export const fetchCreditTypes = async (locale: string) => {
    try {
        const { data } = await api.get(`/${locale}/credit-types`);
        return data;
    } catch (error) {
        console.error('Error fetching credit types:', error);
        throw error;
    }
};

export const fetchSingleCreditType = async (locale: string, slug: string) => {
    try {
        const { data } = await api.get(`/${locale}/credit-types/${slug}`);
        return data;
    } catch (error) {
        console.error('Error fetching single credit type:', error);
        throw error;
    }
};

export const submitCreditRequest = async (formData: FormData) => {
    try {
        const { data } = await api.post('/transfer-credit-request', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return data;
    } catch (error) {
        console.error('Error submitting credit request:', error);
        throw error;
    }
};

export const fetchDashboardSettings = async (locale: string) => {
    try {
        const { data } = await api.get(`/${locale}/dashboard-settings`);
        return data;
    } catch (error) {
        console.error('Error fetching dashboard settings:', error);
        throw error;
    }
};

export const updateUserInfo = async (locale: string, userData: Record<string, unknown>) => {
    try {
        const { data } = await api.put(`/${locale}/user/update`, userData);
        return data;
    } catch (error) {
        console.error('Error updating user info:', error);
        throw error;
    }
};

export const updateUserPassword = async (locale: string, passwordData: Record<string, unknown>) => {
    try {
        const { data } = await api.put(`/${locale}/change-password`, passwordData);
        return data;
    } catch (error) {
        console.error('Error updating user password:', error);
        throw error;
    }
};