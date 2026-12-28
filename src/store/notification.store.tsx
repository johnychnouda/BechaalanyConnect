import { create } from 'zustand';

/** `pending` is neutral: something is still being looked at, nothing succeeded or failed. */
export type NotificationType = 'success' | 'rejected' | 'pending';
export type NotificationFilterType = 'success' | 'rejected' | 'all' | 'credits';
export type NotificationStatus = 'read' | 'unread';

export interface Notification {
  id: number;
  status: NotificationType;
  title: string;
  description: string;
  date: string;
  readStatus: NotificationStatus;
  type?: 'credit' | 'order' | 'system';
  amount?: number;
  request_id?: string;
  /** The page this notification is about. */
  href?: string;
}

interface NotificationStore {
  /** The rows loaded so far, newest first. */
  notifications: Notification[];
  /** Every unread notification of the account, also those not loaded: the header's badge. */
  count: number;
  filter: NotificationFilterType;
  setFilter: (filter: NotificationFilterType) => void;
  /** Replaces the list. `unreadCount` is the API's figure; without it the list is counted. */
  setNotifications: (notifications: Notification[], unreadCount?: number) => void;
  /** Adds an older page, skipping rows already shown. */
  appendNotifications: (notifications: Notification[], unreadCount: number) => void;
  setUnreadCount: (count: number) => void;
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  markAsRead: (id: number) => void;
  markAllAsRead: () => void;
  /** Empties the screen only: nothing is deleted. */
  clearAll: () => void;
  deleteNotification: (id: number) => void;
}

const isUnread = (n: Notification) => n.readStatus === 'unread';

/** The badge after `id` stops being an unread row. */
const countWithout = (state: NotificationStore, id: number) =>
  state.notifications.some((n) => n.id === id && isUnread(n)) ? Math.max(0, state.count - 1) : state.count;

export const useNotificationStore = create<NotificationStore>((set) => ({
  notifications: [],
  count: 0,
  filter: 'all',

  setFilter: (filter) => set({ filter }),

  setNotifications: (notifications, unreadCount) =>
    set({ notifications, count: unreadCount ?? notifications.filter(isUnread).length }),

  appendNotifications: (older, unreadCount) =>
    set((state) => {
      const shown = new Set(state.notifications.map((n) => n.id));
      return { notifications: [...state.notifications, ...older.filter((n) => !shown.has(n.id))], count: unreadCount };
    }),

  setUnreadCount: (count) => set({ count }),

  addNotification: (notification) =>
    set((state) => ({
      // An id of its own until the next load brings the server's rows.
      notifications: [{ ...notification, id: Date.now() + Math.random() }, ...state.notifications],
      count: state.count + (notification.readStatus === 'unread' ? 1 : 0),
    })),

  markAsRead: (id) =>
    set((state) => ({
      count: countWithout(state, id),
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, readStatus: 'read' as const } : n)),
    })),

  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, readStatus: 'read' as const })),
      count: 0,
    })),

  clearAll: () => set({ notifications: [], count: 0 }),

  deleteNotification: (id) =>
    set((state) => ({
      count: countWithout(state, id),
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
}));
