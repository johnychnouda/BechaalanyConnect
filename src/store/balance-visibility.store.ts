import { create } from 'zustand';

const KEY = 'show-balance';

interface BalanceVisibility {
  isVisible: boolean;
  /** The choice saved on this device. Call it after mount: the server always sends the hidden form. */
  restore: () => void;
  toggle: () => void;
  /** On sign-out, so the next person on this device starts with a hidden balance. */
  forget: () => void;
}

/** One choice for every place the balance is shown. Storage can be blocked, and then it lasts until reload. */
export const useBalanceVisibility = create<BalanceVisibility>()((set, get) => ({
  isVisible: false,
  restore: () => {
    try {
      set({ isVisible: localStorage.getItem(KEY) === '1' });
    } catch {}
  },
  toggle: () => {
    const isVisible = !get().isVisible;
    set({ isVisible });
    try {
      localStorage.setItem(KEY, isVisible ? '1' : '0');
    } catch {}
  },
  forget: () => {
    set({ isVisible: false });
    try {
      localStorage.removeItem(KEY);
    } catch {}
  },
}));
