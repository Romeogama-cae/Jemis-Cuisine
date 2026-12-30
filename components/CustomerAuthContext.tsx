'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLanguage } from '@/components/LanguageContext';
import type {
  Order,
  PublicCustomerUser,
  ReservationRequest,
  SiteLanguage,
} from '@/lib/types';

export type CustomerAuthModalMode = 'login' | 'register';
export type CustomerProfileTab = 'orders' | 'reservations' | 'settings';

interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  defaultAddress?: string;
  password: string;
  confirmPassword: string;
  language?: SiteLanguage;
}

interface UpdateProfilePayload {
  fullName?: string;
  phone?: string;
  defaultAddress?: string;
  language?: SiteLanguage;
  currentPassword?: string;
  newPassword?: string;
  confirmNewPassword?: string;
}

interface CustomerAuthContextValue {
  customer: PublicCustomerUser | null;
  orders: Order[];
  reservations: ReservationRequest[];
  loading: boolean;
  isAuthenticated: boolean;
  authModalOpen: boolean;
  authModalMode: CustomerAuthModalMode;
  authPromptReason: string | null;
  profileDrawerOpen: boolean;
  profileTab: CustomerProfileTab;
  reservationNotice: ReservationRequest | null;
  dismissReservationNotice: () => void;
  openAuthModal: (mode?: CustomerAuthModalMode, reason?: string | null) => void;
  closeAuthModal: () => void;
  setAuthModalMode: (mode: CustomerAuthModalMode) => void;
  openProfileDrawer: (tab?: CustomerProfileTab) => void;
  closeProfileDrawer: () => void;
  setProfileTab: (tab: CustomerProfileTab) => void;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (payload: RegisterPayload) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (
    payload: UpdateProfilePayload
  ) => Promise<{ ok: boolean; error?: string; customer?: PublicCustomerUser }>;
  refreshCustomerData: () => Promise<void>;
  customerAuthFetch: (url: string, init?: RequestInit) => Promise<Response>;
}

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null);

export function CustomerAuthProvider({ children }: { children: React.ReactNode }) {
  const { lang, setLang } = useLanguage();
  // Le jeton de session client reste strictement en mémoire React (jamais dans localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const [customer, setCustomer] = useState<PublicCustomerUser | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reservations, setReservations] = useState<ReservationRequest[]>([]);
  const [loading, setLoading] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<CustomerAuthModalMode>('login');
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<CustomerProfileTab>('orders');
  const [reservationNotice, setReservationNotice] = useState<ReservationRequest | null>(null);
  const prevResvStatusRef = useRef<Map<string, ReservationRequest['status']> | null>(null);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const customerAuthFetch = useCallback(async (url: string, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    if (tokenRef.current) {
      headers.set('Authorization', `Bearer ${tokenRef.current}`);
    }
    return fetch(url, {
      ...init,
      headers,
      cache: 'no-store',
    });
  }, []);

  const refreshCustomerData = useCallback(async () => {
    if (!tokenRef.current) return;
    try {
      const res = await fetch('/api/customer/me', {
        headers: { Authorization: `Bearer ${tokenRef.current}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        tokenRef.current = null;
        setToken(null);
        setCustomer(null);
        setOrders([]);
        setReservations([]);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (data.customer) setCustomer(data.customer);
      if (Array.isArray(data.orders)) setOrders(data.orders);
      if (Array.isArray(data.reservations)) {
        const nextList = data.reservations as ReservationRequest[];
        const prevMap = prevResvStatusRef.current;
        if (prevMap !== null) {
          const changed = nextList.find((r) => {
            const oldStatus = prevMap.get(r.id);
            return (
              oldStatus === 'en_attente' &&
              (r.status === 'confirmee' || r.status === 'annulee')
            );
          });
          if (changed) {
            setReservationNotice(changed);
          }
        }
        prevResvStatusRef.current = new Map(nextList.map((r) => [r.id, r.status]));
        setReservations(nextList);
      }
    } catch {
      // Silencieux en cas de micro-coupure réseau
    }
  }, []);

  // Flux temps réel SSE isolé + rafraîchissement de secours toutes les 5 s tant que le client est connecté
  useEffect(() => {
    if (!token) return;
    let active = true;
    let es: EventSource | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const connectSse = async () => {
      try {
        const res = await fetch('/api/customer/sse-ticket', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!active || !res.ok) return;
        const data = await res.json();
        if (!active || !data.ticket) return;
        es = new EventSource(`/api/events?ticket=${encodeURIComponent(data.ticket)}`);
        es.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (
              payload.type === 'order_created' ||
              payload.type === 'order_updated' ||
              payload.type === 'reservations_updated'
            ) {
              void refreshCustomerData();
            }
          } catch {
            // Ignore malformed SSE ping
          }
        };
      } catch {
        // Fallback polling takes over
      }
    };

    void connectSse();
    pollTimer = setInterval(() => {
      void refreshCustomerData();
    }, 5000);

    return () => {
      active = false;
      if (es) es.close();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [token, refreshCustomerData]);

  const login = useCallback(
    async (email: string, password: string) => {
      setLoading(true);
      try {
        const res = await fetch('/api/customer/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Identifiants invalides.' };
        }
        tokenRef.current = data.token;
        setToken(data.token);
        setCustomer(data.customer);
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        const nextResv = Array.isArray(data.reservations)
          ? (data.reservations as ReservationRequest[])
          : [];
        prevResvStatusRef.current = new Map(nextResv.map((r) => [r.id, r.status]));
        setReservations(nextResv);
        if (data.customer?.language === 'fr' || data.customer?.language === 'en') {
          setLang(data.customer.language);
        }
        setAuthModalOpen(false);
        setAuthPromptReason(null);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Impossible de joindre le serveur.' };
      } finally {
        setLoading(false);
      }
    },
    [setLang]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      setLoading(true);
      try {
        const res = await fetch('/api/customer/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, language: payload.language || lang }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Impossible de créer le compte.' };
        }
        tokenRef.current = data.token;
        setToken(data.token);
        setCustomer(data.customer);
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        const nextResv = Array.isArray(data.reservations)
          ? (data.reservations as ReservationRequest[])
          : [];
        prevResvStatusRef.current = new Map(nextResv.map((r) => [r.id, r.status]));
        setReservations(nextResv);
        if (data.customer?.language === 'fr' || data.customer?.language === 'en') {
          setLang(data.customer.language);
        }
        setAuthModalOpen(false);
        setAuthPromptReason(null);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Impossible de joindre le serveur.' };
      } finally {
        setLoading(false);
      }
    },
    [lang, setLang]
  );

  const logout = useCallback(async () => {
    const activeToken = tokenRef.current;
    tokenRef.current = null;
    setToken(null);
    setCustomer(null);
    setOrders([]);
    setReservations([]);
    setReservationNotice(null);
    prevResvStatusRef.current = null;
    setProfileDrawerOpen(false);
    if (activeToken) {
      try {
        await fetch('/api/customer/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      } catch {
        // Ignore network errors during logout
      }
    }
  }, []);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload) => {
      if (!tokenRef.current) {
        return { ok: false, error: 'Connexion requise.' };
      }
      setLoading(true);
      try {
        const res = await fetch('/api/customer/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenRef.current}`,
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Impossible de mettre à jour le profil.' };
        }
        if (data.customer) {
          setCustomer(data.customer);
          if (data.customer.language === 'fr' || data.customer.language === 'en') {
            setLang(data.customer.language);
          }
        }
        return { ok: true, customer: data.customer };
      } catch {
        return { ok: false, error: 'Impossible de joindre le serveur.' };
      } finally {
        setLoading(false);
      }
    },
    [setLang]
  );

  const openAuthModal = useCallback(
    (mode: CustomerAuthModalMode = 'login', reason: string | null = null) => {
      setAuthModalMode(mode);
      setAuthPromptReason(reason);
      setAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthPromptReason(null);
  }, []);

  const openProfileDrawer = useCallback((tab: CustomerProfileTab = 'orders') => {
    setProfileTab(tab);
    setProfileDrawerOpen(true);
    if (tokenRef.current) {
      void refreshCustomerData();
    }
  }, [refreshCustomerData]);

  const closeProfileDrawer = useCallback(() => {
    setProfileDrawerOpen(false);
  }, []);

  const dismissReservationNotice = useCallback(() => {
    setReservationNotice(null);
  }, []);

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        orders,
        reservations,
        loading,
        isAuthenticated: Boolean(customer && token),
        authModalOpen,
        authModalMode,
        authPromptReason,
        profileDrawerOpen,
        profileTab,
        reservationNotice,
        dismissReservationNotice,
        openAuthModal,
        closeAuthModal,
        setAuthModalMode,
        openProfileDrawer,
        closeProfileDrawer,
        setProfileTab,
        login,
        register,
        logout,
        updateProfile,
        refreshCustomerData,
        customerAuthFetch,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth(): CustomerAuthContextValue {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth doit être utilisé dans <CustomerAuthProvider>');
  }
  return ctx;
}
