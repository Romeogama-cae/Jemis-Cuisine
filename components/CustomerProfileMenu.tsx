'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarCheck,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Globe,
  LogOut,
  MessageCircle,
  Package,
  Phone,
  Printer,
  QrCode,
  RefreshCw,
  Settings,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useCustomerAuth } from '@/components/CustomerAuthContext';
import { useLanguage } from '@/components/LanguageContext';
import { EDITORIAL_EASE } from '@/components/MotionPrimitives';
import { ReceiptModal } from '@/components/ReceiptModal';
import { ReservationVoucherModal } from '@/components/ReservationVoucherModal';
import { PhoneInput } from '@/components/PhoneInput';
import { ORDER_STATUS_I18N, RESERVATION_STATUS_I18N } from '@/lib/i18n';
import { downloadReceiptPdf } from '@/lib/pdf-export';
import {
  CARD_BRAND_LABELS,
  formatDateTimeFr,
  formatMoney,
  formatOrderDestination,
  MOBILE_MONEY_LABELS,
  type Order,
  type OrderStatus,
  type ReservationRequest,
  type RestaurantConfig,
  type SiteLanguage,
} from '@/lib/types';

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getFirstName(name: string): string {
  const first = name.trim().split(/\s+/)[0];
  return first || name;
}

function formatEquivalentFc(amountMinor: number, restaurant: RestaurantConfig): string | null {
  if (restaurant.currency !== 'USD' || !restaurant.usdRateFc || restaurant.usdRateFc <= 0) {
    return null;
  }
  const fc = Math.round((amountMinor / 100) * restaurant.usdRateFc);
  return `${fc.toLocaleString('fr-FR')} FC`;
}

function getOrderStepIndex(status: OrderStatus): number {
  switch (status) {
    case 'en_attente_serveur':
      return 0;
    case 'validee_cuisine':
      return 1;
    case 'prete':
      return 2;
    case 'servie':
      return 3;
    case 'payee':
      return 4;
    default:
      return -1;
  }
}

function getOrderBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'en_attente_serveur':
      return 'border-[#F7B733]/50 bg-[#F59B0A]/15 text-[#F7B733]';
    case 'validee_cuisine':
      return 'border-sky-500/40 bg-sky-500/15 text-sky-300';
    case 'prete':
      return 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300';
    case 'servie':
    case 'payee':
      return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200';
    case 'refusee':
    case 'annulee':
      return 'border-red-500/40 bg-red-500/15 text-red-300';
    default:
      return 'border-white/20 bg-white/5 text-[#D8D1C5]';
  }
}

function OrderHistoryCard({
  order,
  restaurant,
  lang,
  onViewInvoice,
  onPrintInvoice,
}: {
  order: Order;
  restaurant: RestaurantConfig;
  lang: SiteLanguage;
  onViewInvoice: (order: Order) => void;
  onPrintInvoice: (order: Order) => void;
}) {
  const { t } = useLanguage();
  const [pdfBusy, setPdfBusy] = useState(false);
  const statusLabel = ORDER_STATUS_I18N[lang][order.status];
  const stepIndex = getOrderStepIndex(order.status);
  const fcEq = formatEquivalentFc(order.totalMinor, restaurant);
  const steps =
    lang === 'en'
      ? ['Waiter', 'Kitchen', 'Ready', 'Served']
      : ['Serveur', 'Cuisine', 'Prête', 'Servie'];

  return (
    <div className="border border-white/[0.08] bg-[#151412] p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-xs font-semibold text-[#F7B733]">
              {order.orderCode}
            </span>
            {order.receiptNumber && (
              <span className="text-[11px] font-mono-tabular text-[#ABA295]">
                · {t.profile.receiptLabel} {order.receiptNumber}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#ABA295] mt-0.5">
            {formatDateTimeFr(order.createdAt)} · {formatOrderDestination(order)}
          </p>
        </div>
        <span
          className={`text-[10px] uppercase tracking-[0.12em] px-2 py-1 border shrink-0 ${getOrderBadgeClass(
            order.status
          )}`}
        >
          {statusLabel}
        </span>
      </div>

      {stepIndex >= 0 && stepIndex < 4 && (
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          {steps.map((label, idx) => {
            const done = idx <= stepIndex;
            return (
              <div key={label} className="space-y-1">
                <div
                  className="h-1 transition-colors"
                  style={{
                    backgroundColor: done ? '#F59B0A' : 'rgba(255,255,255,0.12)',
                  }}
                />
                <div
                  className={`text-[9px] uppercase tracking-[0.1em] ${
                    done ? 'text-[#F7B733]' : 'text-[#7D766B]'
                  }`}
                >
                  {label}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ul className="space-y-1 border-t border-white/5 pt-2.5 text-xs text-[#D8D1C5]">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-2">
            <span className="truncate">
              <span className="font-mono-tabular text-[#F7B733] mr-1.5">{item.quantity}×</span>
              {item.name}
            </span>
            <span className="font-mono-tabular text-[#A8A095] shrink-0">
              {formatMoney(item.lineTotalMinor, order.currency)}
            </span>
          </li>
        ))}
      </ul>

      {order.refusalReason && (
        <div className="border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
          <span className="font-medium">{t.profile.refusedLabel} :</span> {order.refusalReason}
        </div>
      )}

      {order.cancellation?.reason && (
        <div className="border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
          <span className="font-medium">{t.profile.cancelledLabel} :</span>{' '}
          {order.cancellation.reason}
        </div>
      )}

      {order.fulfillment === 'livraison' && (
        <div className="border border-sky-500/30 bg-sky-500/10 px-3 py-2.5 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-sky-200">
              <Truck className="w-3.5 h-3.5 text-sky-300" />
              {t.profile.driverContactTitle}
            </span>
            <span className="text-[10px] text-sky-300">
              {order.deliveryStatus === 'livree'
                ? t.profile.driverDelivered
                : order.deliveryStatus === 'en_cours'
                ? t.profile.driverEnRoute
                : t.profile.driverWaiting}
            </span>
          </div>
          {order.driverName ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#F5F2EC] font-medium">
                {order.driverName}
                {order.driverPhone ? ` · ${order.driverPhone}` : ''}
              </span>
              {order.driverPhone && (
                <div className="flex gap-1.5">
                  <a
                    href={`tel:${order.driverPhone.replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center gap-1 px-2 py-1 border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 text-[10px] font-semibold"
                  >
                    <Phone className="w-3 h-3" />
                    {t.profile.callDriver}
                  </a>
                  <a
                    href={`https://wa.me/${order.driverPhone.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1 border border-white/15 bg-[#141413] text-[#F5F2EC] text-[10px] font-semibold"
                  >
                    <MessageCircle className="w-3 h-3 text-emerald-400" />
                    {t.profile.whatsappDriver}
                  </a>
                </div>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-[#C9C2B6]">{t.order.driverPhonePending}</p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-white/5 pt-2.5">
        <div className="space-y-1">
          <span className="block text-[11px] uppercase tracking-[0.14em] text-[#A8A095]">
            {order.paymentMethod === 'carte'
              ? `${lang === 'en' ? 'Bank card' : 'Carte bancaire'}${
                  order.paymentCardBrand ? ` · ${CARD_BRAND_LABELS[order.paymentCardBrand]}` : ''
                }${order.paymentCardLast4 ? ` •••• ${order.paymentCardLast4}` : ''}`
              : order.paymentMethod === 'mobile_money'
                ? `${t.order.mobileMoney}${
                    order.paymentMobileProvider
                      ? ` · ${MOBILE_MONEY_LABELS[order.paymentMobileProvider]}`
                      : ''
                  }`
                : lang === 'en'
                  ? 'Express (on-site)'
                  : 'Express (sur place)'}
          </span>
          {order.status === 'payee' && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onViewInvoice(order)}
                className="inline-flex items-center gap-1 px-2 py-1 border border-white/[0.14] text-[10px] uppercase tracking-[0.1em] text-[#F4EFE6] hover:border-white/35 cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                {lang === 'en' ? 'View' : 'Voir'}
              </button>
              <button
                type="button"
                disabled={pdfBusy}
                onClick={async () => {
                  setPdfBusy(true);
                  try {
                    await downloadReceiptPdf(order, restaurant, lang);
                  } finally {
                    setPdfBusy(false);
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 border border-[#F59B0A]/45 text-[10px] uppercase tracking-[0.1em] text-[#F7B733] hover:bg-[#F59B0A]/10 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3 h-3" />
                {pdfBusy ? '…' : 'PDF'}
              </button>
              <button
                type="button"
                onClick={() => onPrintInvoice(order)}
                className="inline-flex items-center gap-1 px-2 py-1 border border-white/[0.14] text-[10px] uppercase tracking-[0.1em] text-[#F4EFE6] hover:border-white/35 cursor-pointer"
              >
                <Printer className="w-3 h-3" />
                {lang === 'en' ? 'Print' : 'Imprimer'}
              </button>
            </div>
          )}
        </div>
        <div className="text-right">
          <span className="font-mono-tabular text-sm font-semibold text-[#F5F2EC]">
            {formatMoney(order.totalMinor, order.currency)}
          </span>
          {fcEq && (
            <span className="block font-mono-tabular text-[11px] text-[#A8A095]">
              ≈ {fcEq}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

const emptySubscribe = () => () => {};

export function CustomerProfileMenu({
  restaurant,
  compact = false,
  onAfterTrigger,
}: {
  restaurant: RestaurantConfig;
  compact?: boolean;
  onAfterTrigger?: () => void;
}) {
  const { t } = useLanguage();
  const {
    customer,
    orders,
    reservations,
    isAuthenticated,
    openAuthModal,
    openProfileDrawer,
  } = useCustomerAuth();

  const accent = restaurant.accentColor || '#F59B0A';
  const activeOrders = orders.filter((o) =>
    ['en_attente_serveur', 'validee_cuisine', 'prete', 'servie'].includes(o.status)
  );
  const confirmedResvCount = reservations.filter((r) => r.status === 'confirmee').length;

  if (isAuthenticated && customer) {
    return (
      <button
        type="button"
        onClick={() => {
          onAfterTrigger?.();
          openProfileDrawer('orders');
        }}
        className={`inline-flex items-center gap-2 border border-[#F7B733]/45 bg-[#F59B0A]/10 hover:bg-[#F59B0A]/20 text-[#F5F2EC] transition-colors cursor-pointer shrink-0 ${
          compact ? 'min-h-[42px] px-4 text-xs' : 'min-h-[40px] px-2.5 sm:px-3 text-[11px]'
        }`}
        aria-label={t.nav.myProfile}
      >
        <span
          className="w-6 h-6 flex items-center justify-center text-[10px] font-semibold text-[#121110] shrink-0"
          style={{ backgroundColor: accent }}
        >
          {getInitials(customer.fullName)}
        </span>
        <span className="max-w-[84px] sm:max-w-[110px] truncate font-medium tracking-[0.06em]">
          {getFirstName(customer.fullName)}
        </span>
        {(activeOrders.length > 0 || confirmedResvCount > 0) && (
          <span
            className="w-2 h-2 shrink-0"
            style={{ backgroundColor: '#10B981' }}
            title={`${activeOrders.length + confirmedResvCount}`}
          />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        onAfterTrigger?.();
        openAuthModal('login');
      }}
      aria-haspopup="dialog"
      className={`inline-flex items-center gap-1.5 sm:gap-2 border border-[#F7B733]/50 text-[#F7B733] hover:bg-[#F59B0A]/15 uppercase tracking-[0.12em] sm:tracking-[0.14em] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
        compact ? 'min-h-[42px] px-4 text-xs' : 'min-h-[40px] px-2.5 sm:px-3.5 text-[10px] sm:text-[11px]'
      }`}
    >
      <User className="w-3.5 h-3.5 shrink-0" />
      <span>{t.nav.signIn}</span>
    </button>
  );
}

export function CustomerAuthOverlays({ restaurant }: { restaurant: RestaurantConfig }) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { lang, setLang, t } = useLanguage();
  const {
    customer,
    orders,
    reservations,
    loading,
    isAuthenticated,
    authModalOpen,
    authModalMode,
    authPromptReason,
    profileDrawerOpen,
    profileTab,
    reservationNotice,
    dismissReservationNotice,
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
  } = useCustomerAuth();

  const accent = restaurant.accentColor || '#F59B0A';

  // Auth modal form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [prevModalKey, setPrevModalKey] = useState('');
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [invoiceAutoPrint, setInvoiceAutoPrint] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedVoucherResv, setSelectedVoucherResv] = useState<ReservationRequest | null>(null);

  const modalKey = `${authModalOpen}:${authModalMode}`;
  if (modalKey !== prevModalKey) {
    setPrevModalKey(modalKey);
    if (authError) setAuthError(null);
  }

  useEffect(() => {
    if (!authModalOpen && !profileDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (authModalOpen) closeAuthModal();
        else if (profileDrawerOpen) closeProfileDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, profileDrawerOpen, closeAuthModal, closeProfileDrawer]);

  // Profile edit form state
  const [editName, setEditName] = useState(customer?.fullName || '');
  const [editPhone, setEditPhone] = useState(customer?.phone || '');
  const [editAddress, setEditAddress] = useState(customer?.defaultAddress || '');
  const [syncedCustomerKey, setSyncedCustomerKey] = useState(
    customer ? `${customer.id}:${customer.updatedAt}` : ''
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const currentCustomerKey = customer ? `${customer.id}:${customer.updatedAt}` : '';
  if (customer && currentCustomerKey !== syncedCustomerKey) {
    setSyncedCustomerKey(currentCustomerKey);
    setEditName(customer.fullName);
    setEditPhone(customer.phone);
    setEditAddress(customer.defaultAddress || '');
  }

  const activeOrders = orders.filter((o) =>
    ['en_attente_serveur', 'validee_cuisine', 'prete', 'servie'].includes(o.status)
  );
  const pastOrders = orders.filter((o) =>
    ['payee', 'refusee', 'annulee'].includes(o.status)
  );

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await login(loginEmail, loginPassword);
    if (!res.ok) {
      setAuthError(res.error || t.auth.errorGeneric);
      return;
    }
    setLoginPassword('');
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (regPassword !== regConfirm) {
      setAuthError(
        lang === 'en'
          ? 'Passwords do not match.'
          : 'Les mots de passe ne correspondent pas.'
      );
      return;
    }
    const res = await register({
      fullName: regName,
      email: regEmail,
      phone: regPhone,
      defaultAddress: regAddress,
      password: regPassword,
      confirmPassword: regConfirm,
      language: lang,
    });
    if (!res.ok) {
      setAuthError(res.error || t.auth.errorGeneric);
      return;
    }
    setRegPassword('');
    setRegConfirm('');
  };

  const handleLanguageChange = async (next: SiteLanguage) => {
    setLang(next);
    if (isAuthenticated) {
      const res = await updateProfile({ language: next });
      if (res.ok) {
        setProfileMsg({ type: 'ok', text: t.profile.savedSuccess });
      }
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    if (newPassword && newPassword !== confirmNewPassword) {
      setProfileMsg({
        type: 'err',
        text:
          lang === 'en'
            ? 'New passwords do not match.'
            : 'Les nouveaux mots de passe ne correspondent pas.',
      });
      return;
    }
    const res = await updateProfile({
      fullName: editName,
      phone: editPhone,
      defaultAddress: editAddress,
      language: lang,
      currentPassword: newPassword ? currentPassword : '',
      newPassword: newPassword || '',
      confirmNewPassword: confirmNewPassword || '',
    });
    if (!res.ok) {
      setProfileMsg({ type: 'err', text: res.error || t.auth.errorGeneric });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setProfileMsg({ type: 'ok', text: t.profile.savedSuccess });
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await refreshCustomerData();
    setRefreshing(false);
  };

  if (!mounted) return null;

  return createPortal(
    <>
      {/* Notification en direct lorsqu'une réservation est validée ou refusée par le gérant */}
      <AnimatePresence>
        {reservationNotice && isAuthenticated && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            role="status"
            className={`fixed top-20 right-4 z-[95] w-[calc(100%-2rem)] max-w-sm border p-4 shadow-2xl space-y-2.5 ${
              reservationNotice.status === 'confirmee'
                ? 'bg-[#13221A] border-emerald-500/50 text-emerald-100'
                : 'bg-[#2B1516] border-red-500/50 text-red-100'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs uppercase tracking-[0.14em] font-semibold">
                  {reservationNotice.status === 'confirmee'
                    ? t.profile.confirmedBannerTitle
                    : t.profile.refusedBannerTitle}
                </div>
                <div className="text-xs opacity-90">
                  {reservationNotice.reservationCode} · {reservationNotice.date} à{' '}
                  {reservationNotice.time} ({reservationNotice.partySize} {t.profile.partyOf})
                </div>
                {reservationNotice.status === 'confirmee' && (
                  <div className="text-[11px] opacity-85">
                    {t.profile.assignedWaiter} :{' '}
                    <strong>
                      {reservationNotice.assignedWaiterName || t.profile.allWaitersLabel}
                    </strong>
                  </div>
                )}
                {reservationNotice.responseNote && (
                  <div className="text-[11px] opacity-90 pt-0.5">
                    « {reservationNotice.responseNote} »
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label={t.profile.close}
                onClick={dismissReservationNotice}
                className="p-1 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                dismissReservationNotice();
                openProfileDrawer('reservations');
              }}
              className="text-[11px] uppercase tracking-[0.14em] underline underline-offset-4 cursor-pointer"
            >
              {t.profile.viewBookings}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Connexion / Inscription (toujours ancré au body, au-dessus de tout le site) */}
      <AnimatePresence>
        {authModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
              onClick={closeAuthModal}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={authModalMode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#151412] border border-white/[0.14] p-6 sm:p-8 space-y-5 shadow-2xl shadow-black/70"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F4EFE6]">
                    {authModalMode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
                  </h2>
                  <p className="text-xs text-[#ABA295] mt-1.5 leading-relaxed">
                    {authModalMode === 'login' ? t.auth.loginSubtitle : t.auth.registerSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeAuthModal}
                  aria-label={t.profile.close}
                  className="h-9 w-9 border border-white/[0.12] flex items-center justify-center text-[#ABA295] hover:text-[#F4EFE6] hover:border-white/35 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {authPromptReason && (
                <div className="border-l-2 border-[#F59B0A] bg-[#F59B0A]/[0.08] px-3.5 py-2.5 text-xs text-[#F4EFE6]/90 leading-relaxed">
                  {authPromptReason}
                </div>
              )}

              <div
                role="tablist"
                aria-label={t.auth.loginTitle}
                className="grid grid-cols-2 border-b border-white/[0.1]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authModalMode === 'login'}
                  onClick={() => {
                    setAuthError(null);
                    setAuthModalMode('login');
                  }}
                  className={`py-3 text-[11px] uppercase tracking-[0.18em] border-b-2 -mb-px transition-colors cursor-pointer ${
                    authModalMode === 'login'
                      ? 'border-[#F59B0A] text-[#F4EFE6] font-semibold'
                      : 'border-transparent text-[#ABA295] hover:text-[#F4EFE6]'
                  }`}
                >
                  {t.auth.tabLogin}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authModalMode === 'register'}
                  onClick={() => {
                    setAuthError(null);
                    setAuthModalMode('register');
                  }}
                  className={`py-3 text-[11px] uppercase tracking-[0.18em] border-b-2 -mb-px transition-colors cursor-pointer ${
                    authModalMode === 'register'
                      ? 'border-[#F59B0A] text-[#F4EFE6] font-semibold'
                      : 'border-transparent text-[#ABA295] hover:text-[#F4EFE6]'
                  }`}
                >
                  {t.auth.tabRegister}
                </button>
              </div>

              {authError && (
                <div className="border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {authError}
                </div>
              )}

              {authModalMode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                      {t.auth.email}
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full h-11 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                      placeholder="nom@exemple.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                      {t.auth.password}
                    </label>
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full h-11 pl-3 pr-10 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute right-0 top-0 h-11 w-10 flex items-center justify-center text-[#A8A095] hover:text-[#F5F2EC] cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-gold w-full h-11 disabled:opacity-60 text-[11px] uppercase tracking-[0.18em] font-semibold cursor-pointer"
                  >
                    {loading ? t.auth.loading : t.auth.submitLogin}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                      {t.auth.fullName}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full h-10 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                        {t.auth.email}
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="w-full h-11 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="reg-phone"
                        className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]"
                      >
                        {t.auth.phone}
                      </label>
                      <PhoneInput
                        id="reg-phone"
                        value={regPhone}
                        onChange={setRegPhone}
                        lang={lang}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                      {t.auth.defaultAddress}
                    </label>
                    <input
                      type="text"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      className="w-full h-10 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                        {t.auth.password}
                      </label>
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full h-10 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C9C2B6]">
                        {t.auth.confirmPassword}
                      </label>
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        className="w-full h-10 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-gold w-full h-11 disabled:opacity-60 text-[11px] uppercase tracking-[0.18em] font-semibold cursor-pointer"
                  >
                    {loading ? t.auth.loading : t.auth.submitRegister}
                  </button>
                </form>
              )}

              <div className="border-t border-white/10 pt-3 flex items-center justify-between text-[11px] text-[#A8A095]">
                <span>{t.auth.stayOnSiteNote}</span>
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setAuthModalMode(authModalMode === 'login' ? 'register' : 'login');
                  }}
                  className="text-[#F7B733] hover:underline shrink-0 cursor-pointer ml-2"
                >
                  {authModalMode === 'login' ? t.auth.switchToRegister : t.auth.switchToLogin}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Tiroir Profil Client */}
      <AnimatePresence>
        {profileDrawerOpen && isAuthenticated && customer && (
          <div className="fixed inset-0 z-[90] flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={closeProfileDrawer}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={t.profile.drawerTitle}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
              className="relative z-10 w-full max-w-lg h-full bg-[#0E0D0C] border-l border-white/[0.1] flex flex-col shadow-2xl shadow-black/70"
            >
              {/* En-tête du profil */}
              <div className="p-5 sm:p-6 border-b border-white/10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="w-12 h-12 flex items-center justify-center font-serif text-lg font-bold text-[#121110] shrink-0"
                    style={{ backgroundColor: accent }}
                  >
                    {getInitials(customer.fullName)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-serif text-xl text-[#F5F2EC] truncate">
                      {customer.fullName}
                    </h2>
                    <p className="text-xs text-[#A8A095] truncate">{customer.email}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      {customer.customerCode && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(customer.customerCode || '');
                              setCopiedCode(true);
                              setTimeout(() => setCopiedCode(false), 1600);
                            } catch {
                              // Clipboard indisponible
                            }
                          }}
                          className="inline-flex items-center gap-1 font-mono-tabular text-[10px] text-[#F7B733] hover:underline cursor-pointer"
                        >
                          {customer.customerCode}
                          {copiedCode ? (
                            <Check className="w-3 h-3 text-[#86EFAC]" />
                          ) : (
                            <Copy className="w-3 h-3 opacity-70" />
                          )}
                        </button>
                      )}
                      <span className="text-[10px] uppercase tracking-[0.12em] text-[#ABA295]">
                        {orders.length} {t.profile.orderCount} · {reservations.length}{' '}
                        {t.profile.reservationCount}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    aria-label={t.profile.refresh}
                    className="h-9 w-9 border border-white/15 flex items-center justify-center text-[#C9C2B6] hover:text-[#F5F2EC] cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={closeProfileDrawer}
                    aria-label={t.profile.close}
                    className="h-9 w-9 border border-white/15 flex items-center justify-center text-[#C9C2B6] hover:text-[#F5F2EC] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Onglets */}
              <div className="grid grid-cols-3 border-b border-white/[0.08] bg-[#151412]">
                {[
                  { id: 'orders' as const, label: t.profile.tabOrders, icon: Package },
                  {
                    id: 'reservations' as const,
                    label: t.profile.tabReservations,
                    icon: CalendarCheck,
                  },
                  { id: 'settings' as const, label: t.profile.tabSettings, icon: Settings },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = profileTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setProfileMsg(null);
                        setProfileTab(tab.id);
                      }}
                      className={`py-3.5 px-2 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.14em] border-b-2 transition-colors cursor-pointer ${
                        active
                          ? 'text-[#F4EFE6] border-[#F59B0A] font-semibold'
                          : 'text-[#ABA295] border-transparent hover:text-[#F4EFE6]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" style={active ? { color: accent } : undefined} />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Contenu scrollable */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
                {profileTab === 'orders' && (
                  <div className="space-y-6">
                    {orders.length === 0 ? (
                      <div className="border border-white/10 bg-[#1A1917] p-8 text-center space-y-4">
                        <Package className="w-8 h-8 mx-auto text-[#F7B733]/70" />
                        <p className="text-sm text-[#C9C2B6]">{t.profile.noOrders}</p>
                        <Link
                          href="/client"
                          onClick={closeProfileDrawer}
                          className="inline-flex min-h-[40px] px-5 bg-[#F59B0A] hover:bg-[#D97706] text-[#121110] text-xs uppercase tracking-[0.14em] font-semibold items-center"
                        >
                          {t.profile.noOrdersCta}
                        </Link>
                      </div>
                    ) : (
                      <>
                        {activeOrders.length > 0 && (
                          <div className="space-y-3">
                            <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#F7B733]">
                              {t.profile.activeOrders} ({activeOrders.length})
                            </h3>
                            <div className="space-y-3">
                              {activeOrders.map((order) => (
                                <OrderHistoryCard
                                  key={order.id}
                                  order={order}
                                  restaurant={restaurant}
                                  lang={lang}
                                  onViewInvoice={(ord) => {
                                    setInvoiceAutoPrint(false);
                                    setSelectedInvoiceOrder(ord);
                                  }}
                                  onPrintInvoice={(ord) => {
                                    setInvoiceAutoPrint(true);
                                    setSelectedInvoiceOrder(ord);
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                        {pastOrders.length > 0 && (
                          <div className="space-y-3">
                            <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#A8A095]">
                              {t.profile.pastOrders} ({pastOrders.length})
                            </h3>
                            <div className="space-y-3">
                              {pastOrders.map((order) => (
                                <OrderHistoryCard
                                  key={order.id}
                                  order={order}
                                  restaurant={restaurant}
                                  lang={lang}
                                  onViewInvoice={(ord) => {
                                    setInvoiceAutoPrint(false);
                                    setSelectedInvoiceOrder(ord);
                                  }}
                                  onPrintInvoice={(ord) => {
                                    setInvoiceAutoPrint(true);
                                    setSelectedInvoiceOrder(ord);
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {profileTab === 'reservations' && (
                  <div className="space-y-3">
                    {reservations.length === 0 ? (
                      <div className="border border-white/10 bg-[#1A1917] p-8 text-center space-y-4">
                        <CalendarCheck className="w-8 h-8 mx-auto text-[#F7B733]/70" />
                        <p className="text-sm text-[#C9C2B6]">{t.profile.noReservations}</p>
                        <Link
                          href="/reservation"
                          onClick={closeProfileDrawer}
                          className="inline-flex min-h-[40px] px-5 bg-[#F59B0A] hover:bg-[#D97706] text-[#121110] text-xs uppercase tracking-[0.14em] font-semibold items-center"
                        >
                          {t.profile.noReservationsCta}
                        </Link>
                      </div>
                    ) : (
                      reservations.map((resv) => (
                        <div
                          key={resv.id}
                          className="border border-white/10 bg-[#1A1917] p-4 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="font-mono-tabular text-xs font-semibold text-[#F7B733]">
                                {resv.reservationCode}
                              </span>
                              <div className="text-sm text-[#F5F2EC] mt-0.5">
                                {resv.date} · {resv.time} · {resv.partySize} {t.profile.partyOf}
                              </div>
                              <div className="text-xs text-[#A8A095]">{resv.zone}</div>
                              <div className="text-[11px] text-[#C9C2B6] mt-0.5">
                                {resv.paymentChoice === 'carte'
                                  ? `${lang === 'en' ? 'Bank card' : 'Carte bancaire'}${
                                      resv.paymentCardBrand
                                        ? ` · ${CARD_BRAND_LABELS[resv.paymentCardBrand]}`
                                        : ''
                                    }${resv.paymentCardLast4 ? ` •••• ${resv.paymentCardLast4}` : ''}`
                                  : resv.paymentChoice === 'mobile_money'
                                    ? `Mobile Money${
                                        resv.paymentMobileProvider
                                          ? ` · ${MOBILE_MONEY_LABELS[resv.paymentMobileProvider]}`
                                          : ''
                                      }`
                                    : resv.paymentChoice === 'en_ligne'
                                      ? lang === 'en'
                                        ? 'Online payment'
                                        : 'Paiement en ligne'
                                      : lang === 'en'
                                        ? 'Express payment (on-site)'
                                        : 'Paiement express (sur place)'}
                              </div>
                            </div>
                            <span
                              className={`text-[10px] uppercase tracking-[0.12em] px-2 py-1 border ${
                                resv.status === 'confirmee'
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                  : resv.status === 'annulee'
                                  ? 'border-red-500/40 bg-red-500/15 text-red-300'
                                  : 'border-[#F7B733]/40 bg-[#F59B0A]/15 text-[#F7B733]'
                              }`}
                            >
                              {RESERVATION_STATUS_I18N[lang][resv.status]}
                            </span>
                          </div>
                          {resv.status === 'confirmee' && (
                            <div className="border border-emerald-500/35 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-100 space-y-2">
                              <div className="space-y-0.5">
                                <div className="font-medium text-emerald-300">
                                  {t.profile.confirmedBannerTitle}
                                  {resv.validatedAt
                                    ? ` · ${formatDateTimeFr(resv.validatedAt)}`
                                    : ''}
                                </div>
                                <div>
                                  {t.profile.assignedWaiter} :{' '}
                                  <strong className="text-emerald-200">
                                    {resv.assignedWaiterName || t.profile.allWaitersLabel}
                                  </strong>
                                </div>
                                {resv.voucherCode && (
                                  <div className="font-mono-tabular text-[11px] text-[#F7B733]">
                                    {resv.voucherType === 'bon_paiement'
                                      ? t.reservation.voucherPaymentTitle
                                      : t.reservation.voucherConfirmTitle}{' '}
                                    : {resv.voucherCode}
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedVoucherResv(resv)}
                                className="btn-gold inline-flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                                {t.profile.viewVoucherQr}
                              </button>
                            </div>
                          )}
                          {resv.notes && (
                            <p className="text-xs text-[#C9C2B6] border-t border-white/5 pt-2">
                              {resv.notes}
                            </p>
                          )}
                          {resv.responseNote && (
                            <div className="border border-[#F7B733]/30 bg-[#F59B0A]/10 px-3 py-2 text-xs text-[#F5F2EC]">
                              <span className="font-medium text-[#F7B733]">
                                {t.profile.managerNote} :
                              </span>{' '}
                              {resv.responseNote}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {profileTab === 'settings' && (
                  <div className="space-y-6">
                    {/* Langue du site entier */}
                    <div className="border border-white/[0.08] bg-[#151412] p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-[#F59B0A]" />
                        <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#F4EFE6] font-medium">
                          {t.profile.languageTitle}
                        </h3>
                      </div>
                      <p className="text-xs text-[#ABA295]">{t.profile.languageDesc}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(['fr', 'en'] as const).map((code) => {
                          const active = lang === code;
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() => handleLanguageChange(code)}
                              className={`h-10 border text-[11px] uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                                active
                                  ? 'btn-gold border-transparent font-semibold'
                                  : 'border-white/[0.12] bg-[#0E0D0C] text-[#ABA295] hover:border-white/35 hover:text-[#F4EFE6]'
                              }`}
                            >
                              {active && <Check className="w-3.5 h-3.5" />}
                              {code === 'fr' ? t.profile.french : t.profile.english}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {profileMsg && (
                      <div
                        className={`px-3.5 py-2.5 text-xs border ${
                          profileMsg.type === 'ok'
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                            : 'border-red-500/40 bg-red-500/10 text-red-200'
                        }`}
                      >
                        {profileMsg.text}
                      </div>
                    )}

                    {/* Modification des informations */}
                    <form onSubmit={handleProfileSave} className="space-y-4">
                      <h3 className="text-xs uppercase tracking-[0.14em] text-[#F7B733]">
                        {t.profile.editProfileTitle}
                      </h3>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] uppercase tracking-[0.12em] text-[#C9C2B6]">
                          {t.profile.fullName}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full h-10 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] uppercase tracking-[0.12em] text-[#C9C2B6]">
                          {t.profile.emailReadonly}
                        </label>
                        <input
                          type="email"
                          readOnly
                          value={customer.email}
                          className="w-full h-10 px-3 bg-[#111111] border border-white/10 text-sm text-[#A8A095]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="edit-phone"
                          className="block text-[11px] uppercase tracking-[0.12em] text-[#C9C2B6]"
                        >
                          {t.profile.phone}
                        </label>
                        <PhoneInput
                          id="edit-phone"
                          value={editPhone}
                          onChange={setEditPhone}
                          lang={lang}
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] uppercase tracking-[0.12em] text-[#C9C2B6]">
                          {t.profile.defaultAddress}
                        </label>
                        <input
                          type="text"
                          value={editAddress}
                          onChange={(e) => setEditAddress(e.target.value)}
                          className="w-full h-10 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                        />
                      </div>

                      <div className="border-t border-white/10 pt-4 space-y-3">
                        <h4 className="text-[11px] uppercase tracking-[0.14em] text-[#A8A095]">
                          {t.profile.passwordSectionTitle}
                        </h4>
                        <input
                          type="password"
                          autoComplete="current-password"
                          placeholder={t.profile.currentPassword}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full h-10 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="password"
                            autoComplete="new-password"
                            placeholder={t.profile.newPassword}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full h-10 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                          />
                          <input
                            type="password"
                            autoComplete="new-password"
                            placeholder={t.profile.confirmNewPassword}
                            value={confirmNewPassword}
                            onChange={(e) => setConfirmNewPassword(e.target.value)}
                            className="w-full h-10 px-3 bg-[#1A1917] border border-white/15 focus:border-[#F7B733] outline-none text-sm text-[#F5F2EC]"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-gold w-full h-11 disabled:opacity-60 text-[11px] uppercase tracking-[0.18em] font-semibold cursor-pointer"
                      >
                        {loading ? t.profile.saving : t.profile.saveChanges}
                      </button>
                    </form>

                    <div className="border-t border-white/10 pt-4">
                      <button
                        type="button"
                        onClick={logout}
                        className="w-full h-10 border border-red-500/40 text-red-300 hover:bg-red-500/10 text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {t.profile.logout}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {selectedInvoiceOrder && selectedInvoiceOrder.status === 'payee' && (
        <ReceiptModal
          order={selectedInvoiceOrder}
          restaurant={restaurant}
          lang={lang}
          title={t.profile.viewInvoice}
          autoPrint={invoiceAutoPrint}
          onClose={() => {
            setSelectedInvoiceOrder(null);
            setInvoiceAutoPrint(false);
          }}
        />
      )}

      {selectedVoucherResv && (
        <ReservationVoucherModal
          reservation={selectedVoucherResv}
          restaurant={restaurant}
          lang={lang}
          onClose={() => setSelectedVoucherResv(null)}
        />
      )}
    </>,
    document.body
  );
}
