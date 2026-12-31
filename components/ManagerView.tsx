'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  ArrowUpRight,
  CalendarClock,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Inbox,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  QrCode,
  Search,
  Star,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  CurrencyCode,
  CustomerInquiry,
  CustomerReview,
  DailyClosing,
  DiningTable,
  InquiryStatus,
  InquiryType,
  ManagerReport,
  MenuCategory,
  MenuItem,
  Order,
  PublicStaffUser,
  ReservationRequest,
  ReservationStatus,
  RestaurantConfig,
  StaffRole,
} from '@/lib/types';
import {
  ACCENT_PRESETS,
  CARD_BRAND_LABELS,
  formatDateTimeFr,
  formatMinorInput,
  formatMoney,
  formatOrderDestination,
  MOBILE_MONEY_LABELS,
  parseMoneyInput,
  ROLE_LABELS,
  STATUS_LABELS,
} from '@/lib/types';
import { downloadReceiptPdf, downloadVoucherPdf } from '@/lib/pdf-export';
import { PhoneInput } from '@/components/PhoneInput';
import { ReceiptModal } from '@/components/ReceiptModal';
import { ReservationVoucherModal } from '@/components/ReservationVoucherModal';
import { useAuth } from '@/components/AuthContext';

interface ManagerViewProps {
  restaurant: RestaurantConfig;
  orders: Order[];
  closings?: DailyClosing[];
  categories?: MenuCategory[];
  menuItems?: MenuItem[];
  tables?: DiningTable[];
  liveRefreshKey?: number;
  onOpenRole?: (role: StaffRole) => void;
  onBootstrapRefresh?: () => Promise<void>;
}

type ManagerTab =
  | 'rapports'
  | 'reservations'
  | 'demandes'
  | 'commentaires'
  | 'carte'
  | 'tables'
  | 'personnel'
  | 'parametres';

const TAB_ITEMS: { key: ManagerTab; label: string }[] = [
  { key: 'rapports', label: 'Vue d’ensemble' },
  { key: 'reservations', label: 'Réservations' },
  { key: 'demandes', label: 'Demandes' },
  { key: 'commentaires', label: 'Avis' },
  { key: 'carte', label: 'Carte' },
  { key: 'tables', label: 'Tables' },
  { key: 'personnel', label: 'Équipe' },
  { key: 'parametres', label: 'Paramètres' },
];

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function ManagerView({
  restaurant,
  orders,
  closings = [],
  categories = [],
  menuItems = [],
  tables = [],
  liveRefreshKey,
  onOpenRole,
  onBootstrapRefresh,
}: ManagerViewProps) {
  const { authFetch } = useAuth();
  const [tab, setTab] = useState<ManagerTab>('rapports');
  const [report, setReport] = useState<ManagerReport | null>(null);
  const [users, setUsers] = useState<PublicStaffUser[]>([]);
  const [reservations, setReservations] = useState<ReservationRequest[]>([]);
  const [waiters, setWaiters] = useState<
    { id: string; fullName: string; username: string; matricule?: string }[]
  >([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [inquiries, setInquiries] = useState<CustomerInquiry[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pdfBusyKey, setPdfBusyKey] = useState<string | null>(null);
  const [newReservationAlert, setNewReservationAlert] = useState<ReservationRequest | null>(null);
  const seenReservationIdsRef = useRef<Set<string> | null>(null);

  // Modales reçus & bons
  const [viewingReceiptOrder, setViewingReceiptOrder] = useState<Order | null>(null);
  const [autoPrintReceipt, setAutoPrintReceipt] = useState(false);
  const [viewingVoucherResv, setViewingVoucherResv] = useState<ReservationRequest | null>(null);
  const [autoPrintVoucher, setAutoPrintVoucher] = useState(false);

  // Modale validation + choix du serveur (ou refus avec note au client)
  const [resvAction, setResvAction] = useState<{
    reservation: ReservationRequest;
    status: ReservationStatus;
  } | null>(null);
  const [selectedWaiterId, setSelectedWaiterId] = useState<string>('all');
  const [resvResponseNote, setResvResponseNote] = useState('');
  const [resvBusy, setResvBusy] = useState(false);

  // Filtre demandes
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus | InquiryType>('all');

  // Gestion de la carte
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCatFilter, setMenuCatFilter] = useState<string>('all');
  const [newCatName, setNewCatName] = useState('');
  const [newItemCatId, setNewItemCatId] = useState(categories[0]?.id || '');
  const [newItemName, setNewItemName] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemPrep, setNewItemPrep] = useState('15');
  const [newItemImage, setNewItemImage] = useState('');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceVal, setEditingPriceVal] = useState('');
  const [menuBusyId, setMenuBusyId] = useState<string | null>(null);

  // Gestion des tables
  const [newTableCode, setNewTableCode] = useState('');
  const [newTableLabel, setNewTableLabel] = useState('');
  const [newTableZone, setNewTableZone] = useState('Salle principale');
  const [newTableCap, setNewTableCap] = useState('4');
  const [tableBusyId, setTableBusyId] = useState<string | null>(null);

  // Formulaire ajout compte employé
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('serveur');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffConfirmPassword, setNewStaffConfirmPassword] = useState('');
  const [resetTarget, setResetTarget] = useState<PublicStaffUser | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');

  // Paramètres établissement
  const [cfgName, setCfgName] = useState(restaurant.name);
  const [cfgTagline, setCfgTagline] = useState(restaurant.tagline);
  const [cfgAddress, setCfgAddress] = useState(restaurant.address);
  const [cfgPhone, setCfgPhone] = useState(restaurant.phone);
  const [cfgSecondaryPhone, setCfgSecondaryPhone] = useState(restaurant.secondaryPhone || '');
  const [cfgEmail, setCfgEmail] = useState(restaurant.email || '');
  const [cfgWhatsapp, setCfgWhatsapp] = useState(restaurant.whatsappNumber || '');
  const [cfgCurrency, setCfgCurrency] = useState<CurrencyCode>(restaurant.currency);
  const [cfgUsdRate, setCfgUsdRate] = useState(String(restaurant.usdRateFc || 2800));
  const [cfgFooter, setCfgFooter] = useState(restaurant.receiptFooter || '');
  const [cfgAccent, setCfgAccent] = useState(restaurant.accentColor || '#F59B0A');
  const [cfgSaving, setCfgSaving] = useState(false);

  const [syncedConfigKey, setSyncedConfigKey] = useState(restaurant.updatedAt);
  if (restaurant.updatedAt !== syncedConfigKey) {
    setSyncedConfigKey(restaurant.updatedAt);
    setCfgName(restaurant.name);
    setCfgTagline(restaurant.tagline);
    setCfgAddress(restaurant.address);
    setCfgPhone(restaurant.phone);
    setCfgSecondaryPhone(restaurant.secondaryPhone || '');
    setCfgEmail(restaurant.email || '');
    setCfgWhatsapp(restaurant.whatsappNumber || '');
    setCfgCurrency(restaurant.currency);
    setCfgUsdRate(String(restaurant.usdRateFc || 2800));
    setCfgFooter(restaurant.receiptFooter || '');
    setCfgAccent(restaurant.accentColor || '#F59B0A');
  }

  const resolvedNewItemCatId =
    newItemCatId && categories.some((c) => c.id === newItemCatId)
      ? newItemCatId
      : categories[0]?.id || '';

  const accent = restaurant.accentColor || '#F59B0A';

  const applyReservations = useCallback((nextList: ReservationRequest[]) => {
    const known = seenReservationIdsRef.current;
    if (known === null) {
      seenReservationIdsRef.current = new Set(nextList.map((r) => r.id));
    } else {
      const freshPending = nextList.find(
        (r) => r.status === 'en_attente' && !known.has(r.id)
      );
      for (const r of nextList) {
        known.add(r.id);
      }
      if (freshPending) {
        setNewReservationAlert(freshPending);
      }
    }
    setReservations(nextList);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [repRes, usrRes, resvRes, revRes, inqRes] = await Promise.all([
        authFetch('/api/staff/reports', { cache: 'no-store' }),
        authFetch('/api/staff/users', { cache: 'no-store' }),
        authFetch('/api/staff/reservations', { cache: 'no-store' }),
        authFetch('/api/staff/reviews', { cache: 'no-store' }),
        authFetch('/api/staff/inquiries', { cache: 'no-store' }),
      ]);
      if (repRes.ok) {
        const repJson = await repRes.json();
        setReport(repJson.report);
      }
      if (usrRes.ok) {
        const usrJson = await usrRes.json();
        setUsers(usrJson.users || []);
      }
      if (resvRes.ok) {
        const resvJson = await resvRes.json();
        applyReservations(resvJson.reservations || []);
        if (Array.isArray(resvJson.waiters)) setWaiters(resvJson.waiters);
      }
      if (revRes.ok) {
        const revJson = await revRes.json();
        setReviews(revJson.reviews || []);
      }
      if (inqRes.ok) {
        const inqJson = await inqRes.json();
        setInquiries(inqJson.inquiries || []);
      }
    } catch {
      // Hors ligne
    }
  }, [authFetch, applyReservations]);

  useEffect(() => {
    let active = true;
    const syncAll = () => {
      Promise.all([
        authFetch('/api/staff/reports', { cache: 'no-store' }),
        authFetch('/api/staff/users', { cache: 'no-store' }),
        authFetch('/api/staff/reservations', { cache: 'no-store' }),
        authFetch('/api/staff/reviews', { cache: 'no-store' }),
        authFetch('/api/staff/inquiries', { cache: 'no-store' }),
      ])
        .then(async ([repRes, usrRes, resvRes, revRes, inqRes]) => {
          if (!active) return;
          if (repRes.ok) {
            const repJson = await repRes.json();
            if (active) setReport(repJson.report);
          }
          if (usrRes.ok) {
            const usrJson = await usrRes.json();
            if (active) setUsers(usrJson.users || []);
          }
          if (resvRes.ok) {
            const resvJson = await resvRes.json();
            if (active) {
              applyReservations(resvJson.reservations || []);
              if (Array.isArray(resvJson.waiters)) setWaiters(resvJson.waiters);
            }
          }
          if (revRes.ok) {
            const revJson = await revRes.json();
            if (active) setReviews(revJson.reviews || []);
          }
          if (inqRes.ok) {
            const inqJson = await inqRes.json();
            if (active) setInquiries(inqJson.inquiries || []);
          }
        })
        .catch(() => {
          // Hors ligne
        });
    };

    syncAll();

    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') {
        authFetch('/api/staff/reservations', { cache: 'no-store' })
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            if (active && json) {
              applyReservations(json.reservations || []);
              if (Array.isArray(json.waiters)) setWaiters(json.waiters);
            }
          })
          .catch(() => {});
      }
    }, 6000);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') syncAll();
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      active = false;
      clearInterval(poll);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [authFetch, liveRefreshKey, applyReservations]);

  const flash = (msg: string) => {
    setMessage(msg);
    setError(null);
    setTimeout(() => setMessage((cur) => (cur === msg ? null : cur)), 3800);
  };

  const copyText = async (value: string, id: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // Clipboard indisponible
    }
  };

  const handleReceiptPdf = async (order: Order) => {
    const key = `rec-${order.id}`;
    setPdfBusyKey(key);
    try {
      await downloadReceiptPdf(order, restaurant, 'fr');
    } catch {
      setError('Impossible de générer le PDF du reçu.');
    } finally {
      setPdfBusyKey(null);
    }
  };

  const handleVoucherPdf = async (resv: ReservationRequest) => {
    const key = `voc-${resv.id}`;
    setPdfBusyKey(key);
    try {
      await downloadVoucherPdf(resv, restaurant, 'fr');
    } catch {
      setError('Impossible de générer le PDF du bon.');
    } finally {
      setPdfBusyKey(null);
    }
  };

  const openResvModal = (reservation: ReservationRequest, status: ReservationStatus) => {
    setError(null);
    setResvAction({ reservation, status });
    setResvResponseNote(reservation.responseNote || '');
    if (status === 'confirmee') {
      const existingValid =
        reservation.assignedWaiterId &&
        waiters.some((w) => w.id === reservation.assignedWaiterId);
      setSelectedWaiterId(
        existingValid
          ? (reservation.assignedWaiterId as string)
          : waiters.length > 0
          ? waiters[0].id
          : 'all'
      );
    } else {
      setSelectedWaiterId('all');
    }
  };

  const submitReservationAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resvAction || resvBusy) return;
    if (
      resvAction.status === 'confirmee' &&
      waiters.length > 0 &&
      (!selectedWaiterId || selectedWaiterId === 'all')
    ) {
      setError('Veuillez choisir le serveur désigné pour cette réservation.');
      return;
    }
    setResvBusy(true);
    setError(null);
    try {
      const res = await authFetch('/api/staff/reservations', {
        method: 'PATCH',
        body: JSON.stringify({
          id: resvAction.reservation.id,
          status: resvAction.status,
          responseNote: resvResponseNote.trim(),
          assignedWaiterId: resvAction.status === 'confirmee' ? selectedWaiterId : null,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || 'Impossible de mettre à jour la réservation.');
        return;
      }
      setNewReservationAlert((cur) => (cur?.id === resvAction.reservation.id ? null : cur));
      const confirmedName = j.reservation?.assignedWaiterName;
      const doneStatus = resvAction.status;
      setResvAction(null);
      setResvResponseNote('');
      await loadData();
      flash(
        doneStatus === 'confirmee'
          ? confirmedName
            ? `Réservation confirmée et transférée à ${confirmedName}.`
            : 'Réservation confirmée.'
          : 'Réservation refusée et client informé.'
      );
    } catch {
      setError('Erreur réseau lors de la mise à jour.');
    } finally {
      setResvBusy(false);
    }
  };

  const toggleInquiryStatus = async (inq: CustomerInquiry) => {
    const nextStatus: InquiryStatus = inq.status === 'nouveau' ? 'traite' : 'nouveau';
    const res = await authFetch('/api/staff/inquiries', {
      method: 'PATCH',
      body: JSON.stringify({ id: inq.id, status: nextStatus }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || 'Impossible de mettre à jour la demande.');
      return;
    }
    setInquiries((prev) => prev.map((it) => (it.id === inq.id ? j.inquiry : it)));
    flash(nextStatus === 'traite' ? 'Demande marquée comme traitée.' : 'Demande réouverte.');
  };

  const moderateReview = async (
    id: string,
    action: 'approve' | 'reject' | 'delete'
  ) => {
    const res = await authFetch('/api/staff/reviews', {
      method: 'PATCH',
      body: JSON.stringify({ id, action }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || 'Action impossible sur ce commentaire.');
      return;
    }
    await loadData();
    flash(
      action === 'approve'
        ? 'Commentaire publié sur le site.'
        : action === 'reject'
        ? 'Commentaire masqué.'
        : 'Commentaire supprimé.'
    );
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newCatName.trim().length < 2) return;
    const res = await authFetch('/api/staff/menu', {
      method: 'POST',
      body: JSON.stringify({ kind: 'category', name: newCatName.trim() }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || 'Impossible d’ajouter la catégorie.');
      return;
    }
    setNewCatName('');
    setNewItemCatId(j.category.id);
    await onBootstrapRefresh?.();
    flash(`Catégorie « ${j.category.name} » ajoutée.`);
  };

  const handleAddMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceMinor = parseMoneyInput(newItemPrice, restaurant.currency);
    if (!Number.isFinite(priceMinor) || priceMinor < 0) {
      setError('Veuillez saisir un prix valide.');
      return;
    }
    if (!resolvedNewItemCatId) {
      setError('Créez d’abord une catégorie.');
      return;
    }
    const res = await authFetch('/api/staff/menu', {
      method: 'POST',
      body: JSON.stringify({
        kind: 'item',
        categoryId: resolvedNewItemCatId,
        name: newItemName.trim(),
        description: newItemDesc.trim(),
        priceMinor,
        prepMinutes: Math.max(1, Number(newItemPrep) || 15),
        imageUrl: newItemImage.trim() || null,
        isAvailable: true,
      }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || 'Impossible d’ajouter ce plat.');
      return;
    }
    setNewItemName('');
    setNewItemDesc('');
    setNewItemPrice('');
    setNewItemImage('');
    await onBootstrapRefresh?.();
    flash(`Plat « ${j.item.name} » ajouté à la carte.`);
  };

  const handleToggleItemAvailability = async (item: MenuItem) => {
    setMenuBusyId(item.id);
    try {
      const res = await authFetch('/api/staff/menu', {
        method: 'PATCH',
        body: JSON.stringify({ id: item.id, isAvailable: !item.isAvailable }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || 'Impossible de modifier la disponibilité.');
        return;
      }
      await onBootstrapRefresh?.();
      flash(`${item.name} : ${!item.isAvailable ? 'disponible' : 'épuisé'}.`);
    } finally {
      setMenuBusyId(null);
    }
  };

  const handleSaveItemPrice = async (item: MenuItem) => {
    const priceMinor = parseMoneyInput(editingPriceVal, restaurant.currency);
    if (!Number.isFinite(priceMinor) || priceMinor < 0) {
      setError('Prix invalide.');
      return;
    }
    setMenuBusyId(item.id);
    try {
      const res = await authFetch('/api/staff/menu', {
        method: 'PATCH',
        body: JSON.stringify({ id: item.id, priceMinor }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || 'Impossible de mettre à jour le prix.');
        return;
      }
      setEditingPriceId(null);
      await onBootstrapRefresh?.();
      flash(`Prix mis à jour pour ${item.name}.`);
    } finally {
      setMenuBusyId(null);
    }
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/staff/tables', {
      method: 'POST',
      body: JSON.stringify({
        code: newTableCode.trim().toUpperCase(),
        label: newTableLabel.trim(),
        zone: newTableZone.trim() || 'Salle principale',
        capacity: Math.max(1, Math.min(30, Number(newTableCap) || 4)),
      }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || 'Impossible de créer la table.');
      return;
    }
    setNewTableCode('');
    setNewTableLabel('');
    await onBootstrapRefresh?.();
    flash(`Table ${j.table.code} créée.`);
  };

  const handleToggleTable = async (t: DiningTable) => {
    setTableBusyId(t.id);
    try {
      const res = await authFetch('/api/staff/tables', {
        method: 'PATCH',
        body: JSON.stringify({ id: t.id, isActive: !t.isActive }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || 'Impossible de modifier la table.');
        return;
      }
      await onBootstrapRefresh?.();
      flash(`Table ${t.code} ${!t.isActive ? 'activée' : 'désactivée'}.`);
    } finally {
      setTableBusyId(null);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newStaffPassword !== newStaffConfirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    const res = await authFetch('/api/staff/users', {
      method: 'POST',
      body: JSON.stringify({
        fullName: newStaffName.trim(),
        role: newStaffRole,
        email: newStaffEmail.trim(),
        phone: newStaffPhone.trim() || undefined,
        password: newStaffPassword,
        confirmPassword: newStaffConfirmPassword,
      }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || 'Impossible de créer le compte.');
      return;
    }
    setNewStaffName('');
    setNewStaffEmail('');
    setNewStaffPhone('');
    setNewStaffPassword('');
    setNewStaffConfirmPassword('');
    await loadData();
    const matricule = j.user.matricule || j.user.username;
    flash(`Compte créé · Matricule : ${matricule}`);
  };

  const toggleUserActive = async (u: PublicStaffUser) => {
    const res = await authFetch('/api/staff/users', {
      method: 'PATCH',
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || 'Action refusée.');
      return;
    }
    await loadData();
    flash(`${u.matricule || u.username} ${!u.isActive ? 'activé' : 'désactivé'}.`);
  };

  const updateUserApproval = async (
    u: PublicStaffUser,
    approvalStatus: 'approved' | 'rejected'
  ) => {
    const res = await authFetch('/api/staff/users', {
      method: 'PATCH',
      body: JSON.stringify({ id: u.id, approvalStatus }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || 'Action refusée.');
      return;
    }
    await loadData();
    const label = u.matricule || u.username;
    flash(
      approvalStatus === 'approved'
        ? `Compte ${label} approuvé et activé.`
        : `Demande ${label} refusée.`
    );
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetPasswordValue.length < 6) return;
    const res = await authFetch('/api/staff/users', {
      method: 'PATCH',
      body: JSON.stringify({ id: resetTarget.id, newPassword: resetPasswordValue }),
    });
    const j = await res.json();
    if (!res.ok) {
      setError(j.error || 'Impossible de modifier le mot de passe.');
      return;
    }
    setResetTarget(null);
    setResetPasswordValue('');
    flash(`Mot de passe mis à jour pour ${j.user.matricule || j.user.username}.`);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setCfgSaving(true);
    setError(null);
    try {
      const rate = Number(cfgUsdRate);
      const res = await authFetch('/api/staff/config', {
        method: 'PATCH',
        body: JSON.stringify({
          name: cfgName.trim(),
          tagline: cfgTagline.trim(),
          address: cfgAddress.trim(),
          phone: cfgPhone.trim(),
          secondaryPhone: cfgSecondaryPhone.trim(),
          email: cfgEmail.trim(),
          whatsappNumber: cfgWhatsapp.trim(),
          currency: cfgCurrency,
          usdRateFc: Number.isFinite(rate) && rate >= 500 && rate <= 20000 ? rate : restaurant.usdRateFc,
          receiptFooter: cfgFooter.trim(),
          accentColor: cfgAccent,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || 'Impossible d’enregistrer les paramètres.');
        return;
      }
      await onBootstrapRefresh?.();
      await loadData();
      flash('Paramètres enregistrés et appliqués au site.');
    } finally {
      setCfgSaving(false);
    }
  };

  const sortedReservations = useMemo(
    () =>
      reservations.slice().sort((a, b) => {
        const rank = (r: ReservationRequest) =>
          r.status === 'en_attente' ? 0 : r.status === 'confirmee' ? 1 : 2;
        const diff = rank(a) - rank(b);
        if (diff !== 0) return diff;
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [reservations]
  );

  const pendingResCount = sortedReservations.filter((r) => r.status === 'en_attente').length;
  const newInquiriesCount = inquiries.filter((i) => i.status === 'nouveau').length;
  const pendingReviewsCount = reviews.filter((r) => r.status === 'en_attente').length;
  const pendingStaffCount = users.filter(
    (u) => (u.approvalStatus ?? 'approved') === 'pending'
  ).length;

  const badgeCountFor = (key: ManagerTab) => {
    if (key === 'reservations') return pendingResCount;
    if (key === 'demandes') return newInquiriesCount;
    if (key === 'commentaires') return pendingReviewsCount;
    if (key === 'personnel') return pendingStaffCount;
    return 0;
  };

  const filteredInquiries = useMemo(
    () =>
      inquiries
        .filter((i) => {
          if (inquiryFilter === 'all') return true;
          if (inquiryFilter === 'nouveau' || inquiryFilter === 'traite') {
            return i.status === inquiryFilter;
          }
          return i.type === inquiryFilter;
        })
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'nouveau' ? -1 : 1;
          return b.createdAt.localeCompare(a.createdAt);
        }),
    [inquiries, inquiryFilter]
  );

  const filteredMenuItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menuItems
      .filter((it) => menuCatFilter === 'all' || it.categoryId === menuCatFilter)
      .filter((it) => {
        if (!q) return true;
        return it.name.toLowerCase().includes(q) || it.description.toLowerCase().includes(q);
      });
  }, [menuItems, menuCatFilter, menuSearch]);

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const recentClosedOrders = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'payee' || o.status === 'annulee')
        .sort((a, b) =>
          (b.paidAt || b.createdAt).localeCompare(a.paidAt || a.createdAt)
        )
        .slice(0, 12),
    [orders]
  );

  const sortedUsers = useMemo(
    () =>
      users.slice().sort((a, b) => {
        const rank = (u: PublicStaffUser) => {
          const s = u.approvalStatus ?? 'approved';
          if (s === 'pending') return 0;
          if (s === 'approved' && u.isActive) return 1;
          if (s === 'approved') return 2;
          return 3;
        };
        return rank(a) - rank(b);
      }),
    [users]
  );

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <h1 className="font-display font-medium text-2xl sm:text-3xl text-[#F4EFE6]">
          Espace gérant
        </h1>

        <div className="flex flex-wrap items-center gap-2.5 text-[11px] uppercase tracking-[0.14em] font-medium">
          <Link
            href="/"
            className="min-h-[38px] px-3.5 border border-white/[0.14] bg-[#151412] text-[#F4EFE6] hover:border-white/35 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#F59B0A]" />
            Site public
          </Link>
          <Link
            href="/client"
            className="min-h-[38px] px-3.5 border border-white/[0.14] bg-[#151412] text-[#F4EFE6] hover:border-white/35 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-[#F59B0A]" />
            Commandes
          </Link>
        </div>
      </div>

      {/* Navigation animée */}
      <div className="no-print flex items-center gap-6 border-b border-white/[0.08] overflow-x-auto max-w-full">
        {TAB_ITEMS.map(({ key, label }) => {
          const count = badgeCountFor(key);
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`relative pb-3 text-[11px] uppercase tracking-[0.15em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active ? 'text-[#F4EFE6] font-semibold' : 'text-[#ABA295] hover:text-[#F4EFE6]'
              }`}
            >
              <span>{label}</span>
              {count > 0 && (
                <span className="ml-1.5 font-mono-tabular text-[10px] text-[#F59B0A]">
                  ({count})
                </span>
              )}
              {active && (
                <motion.span
                  layoutId="manager-tab-underline"
                  className="absolute inset-x-0 -bottom-px h-[2px]"
                  style={{ backgroundColor: accent }}
                  transition={{ duration: 0.25, ease: EASE_OUT }}
                />
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {newReservationAlert && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="no-print bg-[#2A241A] border border-[#F59B0A]/60 text-[#F8F1E4] p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <CalendarClock className="w-5 h-5 text-[#F59B0A] shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-[#F7B733]">
                  Nouvelle réservation · {newReservationAlert.reservationCode}
                </div>
                <div className="text-xs text-[#C9C2B6] mt-0.5">
                  {newReservationAlert.customerName} ({newReservationAlert.customerPhone}) —{' '}
                  {newReservationAlert.partySize} pers. le {newReservationAlert.date} à{' '}
                  {newReservationAlert.time} ({newReservationAlert.zone})
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setTab('reservations');
                  setNewReservationAlert(null);
                }}
                className="min-h-[36px] px-3.5 text-xs font-semibold text-[#121110] cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                Ouvrir
              </button>
              <button
                type="button"
                onClick={() => setNewReservationAlert(null)}
                className="min-h-[36px] px-3 text-xs text-[#C9C2B6] hover:text-[#F8F1E4] border border-[#F7B733]/20 cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {message && (
        <div className="no-print bg-[#182920] border border-[#2F7D57] text-[#BBF7D0] px-4 py-3 text-sm">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="no-print bg-[#331819] border border-[#991B1B] text-[#FECACA] px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
        >
          {/* 1. VUE D'ENSEMBLE */}
          {tab === 'rapports' && (
            <div className="space-y-6">
              {report && (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-[#151412] border border-white/[0.08] p-4 space-y-1">
                      <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">
                        Ventes nettes
                      </div>
                      <div className="font-mono-tabular font-semibold text-2xl text-[#F7B733]">
                        {formatMoney(report.salesNetMinor, report.currency)}
                      </div>
                      <div className="text-xs text-[#ABA295]">
                        {report.paidCount} payée{report.paidCount > 1 ? 's' : ''}
                      </div>
                    </div>

                    <div className="bg-[#151412] border border-white/[0.08] p-4 space-y-1">
                      <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">
                        Préparation
                      </div>
                      <div className="font-mono-tabular font-semibold text-2xl text-[#F4EFE6]">
                        {report.avgPrepMinutes !== null ? `${report.avgPrepMinutes} min` : '—'}
                      </div>
                      <div className="text-xs text-[#ABA295]">Moyenne cuisine</div>
                    </div>

                    <div className="bg-[#151412] border border-white/[0.08] p-4 space-y-1">
                      <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">
                        Service
                      </div>
                      <div className="font-mono-tabular font-semibold text-2xl text-[#F4EFE6]">
                        {report.avgServiceMinutes !== null ? `${report.avgServiceMinutes} min` : '—'}
                      </div>
                      <div className="text-xs text-[#ABA295]">Prête → Servie</div>
                    </div>

                    <div className="bg-[#151412] border border-white/[0.08] p-4 space-y-1">
                      <div className="text-[11px] uppercase tracking-[0.14em] text-[#ABA295]">
                        Annul. / Refus
                      </div>
                      <div className="font-mono-tabular font-semibold text-2xl text-[#F4EFE6]">
                        {report.cancelledCount} / {report.refusedCount}
                      </div>
                      <div className="text-xs text-[#ABA295]">
                        {formatMoney(report.cancelledAmountMinor, report.currency)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-[#151412] border border-white/[0.08] p-5 space-y-4">
                      <h2 className="font-display font-medium text-lg">Ventes par heure</h2>
                      {report.hourlySales.length === 0 ? (
                        <p className="text-sm text-[#ABA295] py-10 text-center">
                          Aucune vente encaissée aujourd’hui.
                        </p>
                      ) : (
                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={report.hourlySales}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                              <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#ABA295' }} />
                              <YAxis tick={{ fontSize: 12, fill: '#ABA295' }} />
                              <Tooltip
                                formatter={(value: unknown) =>
                                  formatMoney(Number(value) || 0, report.currency)
                                }
                              />
                              <Bar dataKey="totalMinor" name="Ventes" fill={accent} radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>

                    <div className="bg-[#151412] border border-white/[0.08] p-5 space-y-4">
                      <h2 className="font-display font-medium text-lg">Encaissements</h2>
                      <div className="space-y-3 text-sm">
                        <div className="flex justify-between pb-2 border-b border-white/[0.08]">
                          <span className="text-[#ABA295]">Carte bancaire</span>
                          <span className="font-mono-tabular font-semibold">
                            {formatMoney(report.cardTotalMinor || 0, report.currency)}
                          </span>
                        </div>
                        {report.cardByBrand &&
                          Object.entries(CARD_BRAND_LABELS).map(([k, label]) => {
                            const val =
                              report.cardByBrand?.[k as keyof typeof CARD_BRAND_LABELS] || 0;
                            if (!val) return null;
                            return (
                              <div key={k} className="flex justify-between text-xs pl-3 text-[#ABA295]">
                                <span>{label}</span>
                                <span className="font-mono-tabular">{formatMoney(val, report.currency)}</span>
                              </div>
                            );
                          })}
                        <div className="flex justify-between pb-2 border-b border-white/[0.08]">
                          <span className="text-[#ABA295]">Mobile Money</span>
                          <span className="font-mono-tabular font-semibold">
                            {formatMoney(report.mobileMoneyTotalMinor, report.currency)}
                          </span>
                        </div>
                        {Object.entries(MOBILE_MONEY_LABELS).map(([k, label]) => {
                          const val =
                            report.mobileMoneyByProvider[k as keyof typeof MOBILE_MONEY_LABELS] || 0;
                          if (!val) return null;
                          return (
                            <div key={k} className="flex justify-between text-xs pl-3 text-[#ABA295]">
                              <span>{label}</span>
                              <span className="font-mono-tabular">{formatMoney(val, report.currency)}</span>
                            </div>
                          );
                        })}
                        <div className="flex justify-between pb-2 border-b border-white/[0.08]">
                          <span className="text-[#ABA295]">Express (sur place)</span>
                          <span className="font-mono-tabular font-semibold">
                            {formatMoney(report.cashTotalMinor, report.currency)}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-xs uppercase tracking-[0.14em] text-[#ABA295] pt-2">
                        Meilleures ventes
                      </h3>
                      <ul className="space-y-2 text-xs">
                        {report.topItems.map((it) => (
                          <li key={it.name} className="flex justify-between gap-2">
                            <span className="truncate">
                              {it.quantity}× {it.name}
                            </span>
                            <span className="font-mono-tabular shrink-0 text-[#F7B733]">
                              {formatMoney(it.revenueMinor, report.currency)}
                            </span>
                          </li>
                        ))}
                        {report.topItems.length === 0 && (
                          <li className="text-[#ABA295]">Aucune donnée.</li>
                        )}
                      </ul>
                    </div>
                  </div>
                </>
              )}

              {/* Transactions récentes & reçus (Voir / PDF / Imprimer) */}
              <div className="bg-[#151412] border border-white/[0.08] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display font-medium text-lg">
                    Transactions & reçus ({recentClosedOrders.length})
                  </h2>
                  {onOpenRole && (
                    <button
                      type="button"
                      onClick={() => onOpenRole('caisse')}
                      className="text-xs font-medium text-[#F59B0A] hover:underline cursor-pointer"
                    >
                      Ouvrir la caisse
                    </button>
                  )}
                </div>
                {recentClosedOrders.length === 0 ? (
                  <p className="text-sm text-[#ABA295]">Aucune transaction clôturée.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-white/[0.08] text-[#ABA295]">
                        <tr>
                          <th className="py-2 pr-4 font-medium">Reçu / Commande</th>
                          <th className="py-2 pr-4 font-medium">Destination</th>
                          <th className="py-2 pr-4 font-medium">Statut</th>
                          <th className="py-2 pr-4 font-medium text-right">Montant</th>
                          <th className="py-2 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {recentClosedOrders.map((ord) => (
                          <tr key={ord.id}>
                            <td className="py-2.5 pr-4 font-mono-tabular">
                              <div className="text-[#F7B733] font-semibold">
                                {ord.receiptNumber || ord.orderCode}
                              </div>
                              <div className="text-[11px] text-[#ABA295]">
                                {ord.orderCode} · {formatDateTimeFr(ord.paidAt || ord.createdAt)}
                              </div>
                            </td>
                            <td className="py-2.5 pr-4 text-[#D8D1C5]">
                              {formatOrderDestination(ord)}
                            </td>
                            <td className="py-2.5 pr-4">
                              <span
                                className={
                                  ord.status === 'payee' ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                                }
                              >
                                {STATUS_LABELS[ord.status]}
                              </span>
                            </td>
                            <td className="py-2.5 pr-4 text-right font-mono-tabular font-semibold">
                              {formatMoney(ord.totalMinor, ord.currency)}
                            </td>
                            <td className="py-2.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAutoPrintReceipt(false);
                                    setViewingReceiptOrder(ord);
                                  }}
                                  className="min-h-[30px] px-2.5 border border-white/[0.14] text-[#F4EFE6] hover:border-white/35 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  Voir
                                </button>
                                <button
                                  type="button"
                                  disabled={pdfBusyKey === `rec-${ord.id}`}
                                  onClick={() => handleReceiptPdf(ord)}
                                  className="min-h-[30px] px-2.5 border border-[#F59B0A]/40 text-[#F7B733] hover:bg-[#F59B0A]/10 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <Download className="w-3 h-3" />
                                  {pdfBusyKey === `rec-${ord.id}` ? '…' : 'PDF'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAutoPrintReceipt(true);
                                    setViewingReceiptOrder(ord);
                                  }}
                                  className="min-h-[30px] px-2.5 border border-white/[0.14] text-[#F4EFE6] hover:border-white/35 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Printer className="w-3 h-3" />
                                  Imprimer
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {report && report.cancellations.length > 0 && (
                <div className="bg-[#151412] border border-white/[0.08] p-5 space-y-3">
                  <h2 className="font-display font-medium text-lg">Journal d’annulations</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-white/[0.08] text-[#ABA295]">
                        <tr>
                          <th className="py-2 pr-4 font-medium">Date</th>
                          <th className="py-2 pr-4 font-medium">Commande</th>
                          <th className="py-2 pr-4 font-medium">Auteur</th>
                          <th className="py-2 pr-4 font-medium">Motif</th>
                          <th className="py-2 text-right font-medium">Montant</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {report.cancellations.map((c) => (
                          <tr key={c.id}>
                            <td className="py-2.5 pr-4 font-mono-tabular">
                              {formatDateTimeFr(c.createdAt)}
                            </td>
                            <td className="py-2.5 pr-4 font-mono-tabular font-semibold">
                              {c.orderCode}
                            </td>
                            <td className="py-2.5 pr-4">
                              {c.authorName} ({ROLE_LABELS[c.authorRole]})
                            </td>
                            <td className="py-2.5 pr-4">{c.reason}</td>
                            <td className="py-2.5 text-right font-mono-tabular">
                              {formatMoney(c.amountMinor, c.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {closings.length > 0 && (
                <div className="bg-[#151412] border border-white/[0.08] p-5 space-y-3">
                  <h2 className="font-display font-medium text-lg">
                    Clôtures de caisse ({closings.length})
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-white/[0.08] text-[#ABA295]">
                        <tr>
                          <th className="py-2 pr-4 font-medium">Date</th>
                          <th className="py-2 pr-4 font-medium">Auteur</th>
                          <th className="py-2 pr-4 font-medium text-right">Attendu</th>
                          <th className="py-2 pr-4 font-medium text-right">Déclaré</th>
                          <th className="py-2 pr-4 font-medium text-right">Écart</th>
                          <th className="py-2 pr-4 font-medium text-right">Carte</th>
                          <th className="py-2 pr-4 font-medium text-right">Mobile</th>
                          <th className="py-2 text-right font-medium">Total net</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {closings.map((c) => (
                          <tr key={c.id}>
                            <td className="py-2.5 pr-4 font-mono-tabular">
                              {formatDateTimeFr(c.closedAt)}
                            </td>
                            <td className="py-2.5 pr-4">
                              <div>{c.closedByName}</div>
                              {c.notes && (
                                <div className="text-[11px] text-[#ABA295]">{c.notes}</div>
                              )}
                            </td>
                            <td className="py-2.5 pr-4 text-right font-mono-tabular">
                              {formatMoney(c.cashExpectedMinor, c.currency)}
                            </td>
                            <td className="py-2.5 pr-4 text-right font-mono-tabular">
                              {formatMoney(c.cashDeclaredMinor, c.currency)}
                            </td>
                            <td
                              className={`py-2.5 pr-4 text-right font-mono-tabular font-semibold ${
                                c.cashVarianceMinor === 0 ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                              }`}
                            >
                              {formatMoney(c.cashVarianceMinor, c.currency)}
                            </td>
                            <td className="py-2.5 pr-4 text-right font-mono-tabular">
                              {formatMoney(c.cardTotalMinor || 0, c.currency)}
                            </td>
                            <td className="py-2.5 pr-4 text-right font-mono-tabular">
                              {formatMoney(c.mobileMoneyTotalMinor, c.currency)}
                            </td>
                            <td className="py-2.5 text-right font-mono-tabular font-semibold text-[#F7B733]">
                              {formatMoney(c.totalNetMinor, c.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. RÉSERVATIONS */}
          {tab === 'reservations' && (
            <div className="bg-[#151412] border border-white/[0.08] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-medium text-lg text-[#F4EFE6]">
                  Réservations ({reservations.length})
                </h2>
                <Link
                  href="/reservation"
                  className="text-xs font-medium text-[#F59B0A] hover:underline inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Page réservation
                </Link>
              </div>
              {reservations.length === 0 ? (
                <p className="text-sm text-[#ABA295]">Aucune demande reçue.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-white/[0.08] text-xs text-[#ABA295]">
                      <tr>
                        <th className="py-2.5 pr-4 font-medium">Réf.</th>
                        <th className="py-2.5 pr-4 font-medium">Client</th>
                        <th className="py-2.5 pr-4 font-medium">Date & heure</th>
                        <th className="py-2.5 pr-4 font-medium">Détails</th>
                        <th className="py-2.5 pr-4 font-medium">Statut</th>
                        <th className="py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {sortedReservations.map((r) => (
                        <tr
                          key={r.id}
                          className={r.status === 'en_attente' ? 'bg-[#2A241A]/30' : undefined}
                        >
                          <td className="py-3 pr-4 pl-1 font-mono-tabular text-xs">
                            <div className="font-semibold text-[#F7B733]">{r.reservationCode}</div>
                            <div className="text-[11px] text-[#ABA295] mt-0.5">
                              {formatDateTimeFr(r.createdAt)}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-medium">{r.customerName}</div>
                            <div className="text-xs font-mono-tabular text-[#ABA295]">
                              {r.customerPhone}
                            </div>
                            {r.customerEmail && (
                              <div className="text-xs text-[#ABA295]">{r.customerEmail}</div>
                            )}
                            {r.notes && (
                              <div className="text-xs text-[#D8D1C5] mt-1">« {r.notes} »</div>
                            )}
                          </td>
                          <td className="py-3 pr-4 font-mono-tabular text-xs">
                            {r.date} à {r.time}
                          </td>
                          <td className="py-3 pr-4 text-xs space-y-1">
                            <div>
                              {r.partySize} pers. · {r.zone}
                            </div>
                            <div className="text-[11px] text-[#ABA295]">
                              {r.paymentChoice === 'carte'
                                ? `Carte${r.paymentCardBrand ? ` · ${CARD_BRAND_LABELS[r.paymentCardBrand]}` : ''}${r.paymentCardLast4 ? ` •••• ${r.paymentCardLast4}` : ''}`
                                : r.paymentChoice === 'mobile_money'
                                  ? `Mobile Money${r.paymentMobileProvider ? ` · ${MOBILE_MONEY_LABELS[r.paymentMobileProvider]}` : ''}`
                                  : r.paymentChoice === 'en_ligne'
                                    ? 'En ligne'
                                    : 'Express (sur place)'}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs space-y-1">
                            <span
                              className={`inline-block font-medium ${
                                r.status === 'confirmee'
                                  ? 'text-[#86EFAC]'
                                  : r.status === 'annulee'
                                  ? 'text-[#FCA5A5]'
                                  : 'text-[#F7B733]'
                              }`}
                            >
                              {r.status === 'confirmee'
                                ? 'Confirmée'
                                : r.status === 'annulee'
                                ? 'Refusée'
                                : 'En attente'}
                            </span>
                            {r.status === 'confirmee' && (
                              <div className="space-y-0.5 text-[11px] text-[#C9C2B6]">
                                <div className="flex items-center gap-1">
                                  <UserCheck className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
                                  <span>{r.assignedWaiterName || 'Équipe de salle'}</span>
                                </div>
                                {r.voucherCode && (
                                  <div className="font-mono-tabular text-[10px] text-[#F7B733]">
                                    {r.voucherCode}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              {r.status === 'confirmee' && r.voucherCode && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAutoPrintVoucher(false);
                                      setViewingVoucherResv(r);
                                    }}
                                    className="min-h-[32px] px-2.5 text-xs border border-[#F59B0A]/40 text-[#F7B733] hover:bg-[#2A241A] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <QrCode className="w-3.5 h-3.5" />
                                    Voir
                                  </button>
                                  <button
                                    type="button"
                                    disabled={pdfBusyKey === `voc-${r.id}`}
                                    onClick={() => handleVoucherPdf(r)}
                                    className="min-h-[32px] px-2.5 text-xs border border-[#F59B0A]/40 text-[#F7B733] hover:bg-[#2A241A] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    PDF
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAutoPrintVoucher(true);
                                      setViewingVoucherResv(r);
                                    }}
                                    className="min-h-[32px] px-2.5 text-xs border border-white/[0.14] text-[#F4EFE6] hover:border-white/35 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    Imprimer
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => openResvModal(r, 'confirmee')}
                                className={`min-h-[32px] px-3 text-xs cursor-pointer ${
                                  r.status === 'confirmee'
                                    ? 'border border-white/[0.14] text-[#F4EFE6] hover:border-white/35'
                                    : 'font-semibold text-[#121110]'
                                }`}
                                style={
                                  r.status === 'confirmee'
                                    ? undefined
                                    : { backgroundColor: accent }
                                }
                              >
                                {r.status === 'confirmee' ? 'Serveur' : 'Valider'}
                              </button>
                              {r.status !== 'annulee' && (
                                <button
                                  type="button"
                                  onClick={() => openResvModal(r, 'annulee')}
                                  className="min-h-[32px] px-3 text-xs border border-[#991B1B]/70 text-[#FCA5A5] cursor-pointer"
                                >
                                  Refuser
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 3. DEMANDES (CONTACT & ÉVÉNEMENTS) */}
          {tab === 'demandes' && (
            <div className="bg-[#151412] border border-white/[0.08] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-medium text-lg flex items-center gap-2">
                  <Inbox className="w-4 h-4 text-[#F59B0A]" />
                  Demandes clients ({inquiries.length})
                </h2>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-[0.12em]">
                  {(
                    [
                      ['all', 'Toutes'],
                      ['nouveau', 'Nouvelles'],
                      ['traite', 'Traitées'],
                      ['contact', 'Contact'],
                      ['evenement', 'Événements'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setInquiryFilter(val)}
                      className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                        inquiryFilter === val
                          ? 'border-[#F59B0A] text-[#121110] font-semibold'
                          : 'border-white/[0.12] text-[#ABA295] hover:text-[#F4EFE6]'
                      }`}
                      style={inquiryFilter === val ? { backgroundColor: accent } : undefined}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredInquiries.length === 0 ? (
                <p className="text-sm text-[#ABA295] py-6">Aucune demande dans cette vue.</p>
              ) : (
                <div className="space-y-3">
                  {filteredInquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className={`border p-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4 ${
                        inq.status === 'nouveau'
                          ? 'border-[#F59B0A]/45 bg-[#1B1813]'
                          : 'border-white/[0.08] bg-[#0E0D0C]'
                      }`}
                    >
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span className="font-mono-tabular font-semibold text-[#F7B733]">
                            {inq.inquiryCode}
                          </span>
                          <span className="uppercase tracking-[0.12em] text-[#ABA295]">
                            {inq.type === 'evenement' ? 'Événement' : 'Contact'}
                          </span>
                          <span
                            className={
                              inq.status === 'nouveau'
                                ? 'text-[#F7B733] font-medium'
                                : 'text-[#86EFAC]'
                            }
                          >
                            {inq.status === 'nouveau' ? 'Nouvelle' : 'Traitée'}
                          </span>
                          <span className="text-[#8C8377] font-mono-tabular">
                            {formatDateTimeFr(inq.createdAt)}
                          </span>
                        </div>
                        <div className="text-sm font-medium text-[#F4EFE6]">{inq.name}</div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#C9C2B6]">
                          <a
                            href={`tel:${inq.phone.replace(/[^\d+]/g, '')}`}
                            className="inline-flex items-center gap-1 hover:text-[#F59B0A]"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#F59B0A]" />
                            {inq.phone}
                          </a>
                          <a
                            href={`https://wa.me/${inq.phone.replace(/[^\d]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-emerald-300"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                            WhatsApp
                          </a>
                          {inq.email && (
                            <a
                              href={`mailto:${inq.email}`}
                              className="inline-flex items-center gap-1 hover:text-[#F59B0A]"
                            >
                              <Mail className="w-3.5 h-3.5 text-[#F59B0A]" />
                              {inq.email}
                            </a>
                          )}
                        </div>
                        {inq.type === 'evenement' && (
                          <div className="text-xs text-[#F7B733]">
                            {[
                              inq.eventType,
                              inq.preferredDate ? `Date : ${inq.preferredDate}` : null,
                              inq.guests ? `${inq.guests} invités` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}
                        <p className="text-sm text-[#D8D1C5] whitespace-pre-line break-words">
                          {inq.message}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleInquiryStatus(inq)}
                        className={`min-h-[36px] px-4 text-xs font-semibold shrink-0 cursor-pointer border ${
                          inq.status === 'nouveau'
                            ? 'text-[#121110] border-transparent'
                            : 'border-white/[0.16] text-[#F4EFE6] hover:border-white/40'
                        }`}
                        style={
                          inq.status === 'nouveau' ? { backgroundColor: accent } : undefined
                        }
                      >
                        {inq.status === 'nouveau' ? 'Marquer traitée' : 'Réouvrir'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. COMMENTAIRES CLIENTS */}
          {tab === 'commentaires' && (
            <div className="bg-[#151412] border border-white/[0.08] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-medium text-lg">
                  Avis clients ({reviews.length})
                </h2>
                <Link
                  href="/#commentaires"
                  className="text-xs font-medium text-[#F59B0A] hover:underline inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Voir sur le site
                </Link>
              </div>

              {reviews.length === 0 ? (
                <p className="text-sm text-[#ABA295]">Aucun avis reçu.</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-[#0E0D0C] border border-white/[0.08] p-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                    >
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span
                            className={`font-medium ${
                              rev.status === 'approuve'
                                ? 'text-[#86EFAC]'
                                : rev.status === 'rejete'
                                ? 'text-[#FCA5A5]'
                                : 'text-[#F7B733]'
                            }`}
                          >
                            {rev.status === 'approuve'
                              ? 'Publié'
                              : rev.status === 'rejete'
                              ? 'Masqué'
                              : 'En attente'}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className="w-3.5 h-3.5"
                                style={{
                                  color: n <= rev.rating ? accent : '#46423C',
                                  fill: n <= rev.rating ? accent : 'transparent',
                                }}
                              />
                            ))}
                          </span>
                          <span className="font-medium text-[#F4EFE6]">
                            {rev.isAnonymous || !rev.authorName
                              ? 'Client anonyme'
                              : rev.authorName}
                          </span>
                          <span className="text-[#8C8377] font-mono-tabular">
                            {formatDateTimeFr(rev.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-[#D8D1C5] leading-relaxed whitespace-pre-line break-words">
                          {rev.comment}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {rev.status !== 'approuve' && (
                          <button
                            type="button"
                            onClick={() => moderateReview(rev.id, 'approve')}
                            className="min-h-[34px] px-3 text-xs font-semibold text-[#121110] inline-flex items-center gap-1.5 cursor-pointer"
                            style={{ backgroundColor: accent }}
                          >
                            <Check className="w-3.5 h-3.5" />
                            Publier
                          </button>
                        )}
                        {rev.status !== 'rejete' && (
                          <button
                            type="button"
                            onClick={() => moderateReview(rev.id, 'reject')}
                            className="min-h-[34px] px-3 text-xs font-medium border border-[#991B1B]/70 text-[#FCA5A5] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            {rev.status === 'approuve' ? 'Masquer' : 'Rejeter'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => moderateReview(rev.id, 'delete')}
                          className="min-h-[34px] px-3 text-xs font-medium border border-white/[0.14] text-[#ABA295] hover:text-[#FECACA] hover:border-[#991B1B]/70 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Supprimer
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. GESTION DE LA CARTE */}
          {tab === 'carte' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={handleAddCategory}
                  className="bg-[#151412] border border-white/[0.08] p-5 space-y-3"
                >
                  <h2 className="font-display font-medium text-base">Nouvelle catégorie</h2>
                  <input
                    required
                    type="text"
                    minLength={2}
                    placeholder="Ex. Grillades au feu de bois"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full min-h-[40px] text-xs uppercase tracking-[0.14em] font-semibold text-[#121110] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ajouter
                  </button>
                </form>

                <form
                  onSubmit={handleAddMenuItem}
                  className="lg:col-span-2 bg-[#151412] border border-white/[0.08] p-5 space-y-3"
                >
                  <h2 className="font-display font-medium text-base">Nouveau plat</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <select
                      required
                      value={resolvedNewItemCatId}
                      onChange={(e) => setNewItemCatId(e.target.value)}
                      className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="text"
                      placeholder="Nom du plat"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                    />
                    <input
                      required
                      type="text"
                      placeholder={
                        restaurant.currency === 'USD' ? 'Prix (ex. 14.50)' : 'Prix en FC (ex. 35000)'
                      }
                      value={newItemPrice}
                      onChange={(e) => setNewItemPrice(e.target.value)}
                      className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Description courte"
                      value={newItemDesc}
                      onChange={(e) => setNewItemDesc(e.target.value)}
                      className="sm:col-span-2 min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      max={180}
                      placeholder="Prep. (min)"
                      value={newItemPrep}
                      onChange={(e) => setNewItemPrep(e.target.value)}
                      className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                    />
                    <input
                      type="url"
                      placeholder="URL image (optionnel)"
                      value={newItemImage}
                      onChange={(e) => setNewItemImage(e.target.value)}
                      className="sm:col-span-2 min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] text-xs uppercase tracking-[0.14em] font-semibold text-[#121110] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{ backgroundColor: accent }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Ajouter le plat
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-[#151412] border border-white/[0.08] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="w-4 h-4 text-[#ABA295] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      placeholder="Rechercher un plat…"
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      className="w-full min-h-[38px] pl-9 pr-3 border border-white/[0.12] bg-[#0E0D0C] text-sm text-[#F4EFE6]"
                    />
                  </div>
                  <select
                    value={menuCatFilter}
                    onChange={(e) => setMenuCatFilter(e.target.value)}
                    className="min-h-[38px] px-3 border border-white/[0.12] bg-[#0E0D0C] text-sm text-[#F4EFE6]"
                  >
                    <option value="all">Toutes catégories ({menuItems.length})</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-white/[0.08] text-xs text-[#ABA295]">
                      <tr>
                        <th className="py-2.5 pr-4 font-medium">Plat</th>
                        <th className="py-2.5 pr-4 font-medium">Catégorie</th>
                        <th className="py-2.5 pr-4 font-medium">Prix ({restaurant.currency})</th>
                        <th className="py-2.5 text-right font-medium">Disponibilité</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {filteredMenuItems.map((it) => (
                        <tr key={it.id} className={!it.isAvailable ? 'opacity-60' : undefined}>
                          <td className="py-3 pr-4">
                            <div className="font-medium text-[#F4EFE6]">{it.name}</div>
                            {it.description && (
                              <div className="text-xs text-[#ABA295] line-clamp-1">
                                {it.description}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#ABA295]">
                            {categoryNameById.get(it.categoryId) || '—'}
                          </td>
                          <td className="py-3 pr-4 font-mono-tabular text-xs">
                            {editingPriceId === it.id ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editingPriceVal}
                                  onChange={(e) => setEditingPriceVal(e.target.value)}
                                  className="w-24 min-h-[30px] px-2 border border-[#F59B0A] bg-[#0E0D0C] text-[#F4EFE6]"
                                />
                                <button
                                  type="button"
                                  disabled={menuBusyId === it.id}
                                  onClick={() => handleSaveItemPrice(it)}
                                  className="px-2 py-1 text-[11px] font-semibold text-[#121110] cursor-pointer"
                                  style={{ backgroundColor: accent }}
                                >
                                  OK
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPriceId(null)}
                                  className="px-2 py-1 text-[11px] text-[#ABA295] cursor-pointer"
                                >
                                  Annul.
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPriceId(it.id);
                                  setEditingPriceVal(
                                    formatMinorInput(it.priceMinor, restaurant.currency)
                                  );
                                }}
                                className="text-[#F7B733] hover:underline cursor-pointer"
                              >
                                {formatMoney(it.priceMinor, restaurant.currency)}
                              </button>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              disabled={menuBusyId === it.id}
                              onClick={() => handleToggleItemAvailability(it)}
                              className={`min-h-[32px] px-3 text-xs font-medium border cursor-pointer disabled:opacity-50 ${
                                it.isAvailable
                                  ? 'border-[#2F7D57]/60 bg-[#182920] text-[#86EFAC]'
                                  : 'border-[#991B1B]/60 bg-[#331819] text-[#FCA5A5]'
                              }`}
                            >
                              {it.isAvailable ? 'Disponible' : 'Épuisé'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 6. GESTION DES TABLES */}
          {tab === 'tables' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddTable}
                className="bg-[#151412] border border-white/[0.08] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
              >
                <input
                  required
                  type="text"
                  pattern="[a-zA-Z0-9_-]{2,16}"
                  placeholder="Code (ex. T12)"
                  value={newTableCode}
                  onChange={(e) => setNewTableCode(e.target.value)}
                  className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                />
                <input
                  required
                  type="text"
                  placeholder="Libellé (ex. Table 12)"
                  value={newTableLabel}
                  onChange={(e) => setNewTableLabel(e.target.value)}
                  className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                />
                <input
                  required
                  type="text"
                  placeholder="Zone (ex. Terrasse)"
                  value={newTableZone}
                  onChange={(e) => setNewTableZone(e.target.value)}
                  className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                />
                <input
                  required
                  type="number"
                  min={1}
                  max={30}
                  placeholder="Places"
                  value={newTableCap}
                  onChange={(e) => setNewTableCap(e.target.value)}
                  className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 text-xs uppercase tracking-[0.14em] font-semibold text-[#121110] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter table
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {tables.map((t) => (
                  <div
                    key={t.id}
                    className={`bg-[#151412] border p-4 flex flex-col justify-between gap-4 ${
                      t.isActive ? 'border-white/[0.08]' : 'border-white/[0.04] opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-mono-tabular text-xs font-semibold text-[#F7B733]">
                          {t.code}
                        </div>
                        <div className="font-display text-lg text-[#F4EFE6]">{t.label}</div>
                        <div className="text-xs text-[#ABA295]">
                          {t.zone} · {t.capacity} place{t.capacity > 1 ? 's' : ''}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-medium ${
                          t.isActive ? 'text-[#86EFAC]' : 'text-[#ABA295]'
                        }`}
                      >
                        {t.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/t/${encodeURIComponent(t.code)}`}
                        className="flex-1 min-h-[34px] px-3 border border-[#F59B0A]/40 text-[#F7B733] hover:bg-[#F59B0A]/10 text-xs inline-flex items-center justify-center gap-1.5"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Ouvrir QR
                      </Link>
                      <button
                        type="button"
                        disabled={tableBusyId === t.id}
                        onClick={() => handleToggleTable(t)}
                        className="min-h-[34px] px-3 border border-white/[0.14] text-xs text-[#F4EFE6] hover:border-white/35 cursor-pointer disabled:opacity-50"
                      >
                        {t.isActive ? 'Désactiver' : 'Activer'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. ÉQUIPE & MATRICULES */}
          {tab === 'personnel' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddUser}
                className="bg-[#151412] border border-white/[0.08] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
              >
                <input
                  required
                  type="text"
                  placeholder="Nom complet"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                />
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
                  className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                >
                  {Object.entries(ROLE_LABELS).map(([role, label]) => (
                    <option key={role} value={role}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="email"
                  placeholder="Adresse e-mail"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                />
                <PhoneInput
                  value={newStaffPhone}
                  onChange={setNewStaffPhone}
                  lang="fr"
                  aria-label="Téléphone"
                />
                <input
                  required
                  type="password"
                  minLength={6}
                  placeholder="Mot de passe (6+ car.)"
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                  className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                />
                <input
                  required
                  type="password"
                  minLength={6}
                  placeholder="Confirmer mot de passe"
                  value={newStaffConfirmPassword}
                  onChange={(e) => setNewStaffConfirmPassword(e.target.value)}
                  className="min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 text-[#121110] text-xs uppercase tracking-[0.14em] font-semibold cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  Créer le compte
                </button>
              </form>

              <div className="bg-[#151412] border border-white/[0.08] overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-white/[0.08] text-xs text-[#ABA295]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Nom</th>
                      <th className="py-3 px-4 font-medium">Matricule</th>
                      <th className="py-3 px-4 font-medium">Contact</th>
                      <th className="py-3 px-4 font-medium">Rôle</th>
                      <th className="py-3 px-4 font-medium">Statut</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {sortedUsers.map((u) => {
                      const status = u.approvalStatus ?? 'approved';
                      const matricule = u.matricule || u.username.toUpperCase();
                      return (
                        <tr key={u.id}>
                          <td className="py-3 px-4 font-medium text-[#F4EFE6]">{u.fullName}</td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => copyText(matricule, u.id)}
                              className="inline-flex items-center gap-1.5 font-mono-tabular text-xs text-[#F7B733] hover:underline cursor-pointer"
                              title="Copier le matricule"
                            >
                              {matricule}
                              {copiedId === u.id ? (
                                <Check className="w-3.5 h-3.5 text-[#86EFAC]" />
                              ) : (
                                <Copy className="w-3 h-3 opacity-70" />
                              )}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#ABA295]">
                            <div>{u.email || '—'}</div>
                            {u.phone && (
                              <div className="font-mono-tabular text-[11px] text-[#F7B733]/80">
                                {u.phone}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs">{ROLE_LABELS[u.role]}</td>
                          <td className="py-3 px-4 text-xs whitespace-nowrap">
                            {status === 'pending' && (
                              <span className="text-[#FCD34D] font-medium">En attente</span>
                            )}
                            {status === 'rejected' && (
                              <span className="text-[#FCA5A5] font-medium">Refusé</span>
                            )}
                            {status === 'approved' && (
                              <span
                                className={
                                  u.isActive ? 'text-[#86EFAC] font-medium' : 'text-[#ABA295]'
                                }
                              >
                                {u.isActive ? 'Actif' : 'Désactivé'}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {onOpenRole && u.role !== 'gerant' && status === 'approved' && u.isActive && (
                                <button
                                  type="button"
                                  onClick={() => onOpenRole(u.role)}
                                  className="min-h-[32px] px-2.5 text-xs border border-[#F59B0A]/40 text-[#F7B733] hover:bg-[#F59B0A]/10 cursor-pointer"
                                >
                                  Ouvrir
                                </button>
                              )}
                              {status === 'pending' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => updateUserApproval(u, 'approved')}
                                    className="min-h-[32px] px-3 text-xs font-semibold bg-[#182920] text-[#86EFAC] border border-[#2F7D57]/60 cursor-pointer"
                                  >
                                    Approuver
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateUserApproval(u, 'rejected')}
                                    className="min-h-[32px] px-3 text-xs font-semibold bg-[#331819] text-[#FCA5A5] border border-[#991B1B]/60 cursor-pointer"
                                  >
                                    Refuser
                                  </button>
                                </>
                              ) : status === 'rejected' ? (
                                <button
                                  type="button"
                                  onClick={() => updateUserApproval(u, 'approved')}
                                  className="min-h-[32px] px-3 text-xs font-semibold bg-[#182920] text-[#86EFAC] border border-[#2F7D57]/60 cursor-pointer"
                                >
                                  Approuver
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setResetTarget(u);
                                      setResetPasswordValue('');
                                    }}
                                    className="min-h-[32px] px-2.5 text-xs border border-white/[0.14] text-[#F4EFE6] hover:bg-white/5 cursor-pointer"
                                  >
                                    Mot de passe
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleUserActive(u)}
                                    className="min-h-[32px] px-2.5 text-xs border border-white/[0.14] text-[#ABA295] hover:text-[#F4EFE6] cursor-pointer"
                                  >
                                    {u.isActive ? 'Désactiver' : 'Activer'}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {resetTarget && (
                <form
                  onSubmit={handleResetPassword}
                  className="bg-[#151412] border border-[#F59B0A]/30 p-5 flex flex-wrap items-end gap-3"
                >
                  <div className="flex-1 min-w-[200px] space-y-1">
                    <label className="text-xs font-semibold text-[#F7B733]">
                      Nouveau mot de passe · {resetTarget.fullName} (
                      {resetTarget.matricule || resetTarget.username})
                    </label>
                    <input
                      required
                      type="password"
                      minLength={6}
                      value={resetPasswordValue}
                      onChange={(e) => setResetPasswordValue(e.target.value)}
                      placeholder="Minimum 6 caractères"
                      className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 text-[#121110] text-xs uppercase tracking-[0.14em] font-semibold cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    Enregistrer
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetTarget(null)}
                    className="min-h-[42px] px-4 border border-white/[0.16] text-xs text-[#F4EFE6] cursor-pointer"
                  >
                    Annuler
                  </button>
                </form>
              )}
            </div>
          )}

          {/* 8. PARAMÈTRES ÉTABLISSEMENT */}
          {tab === 'parametres' && (
            <form
              onSubmit={handleSaveConfig}
              className="bg-[#151412] border border-white/[0.08] p-6 space-y-6"
            >
              <h2 className="font-display font-medium text-lg">Paramètres de l’établissement</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Nom du restaurant
                  </label>
                  <input
                    required
                    type="text"
                    value={cfgName}
                    onChange={(e) => setCfgName(e.target.value)}
                    className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Slogan court
                  </label>
                  <input
                    type="text"
                    value={cfgTagline}
                    onChange={(e) => setCfgTagline(e.target.value)}
                    className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Adresse complète
                  </label>
                  <input
                    type="text"
                    value={cfgAddress}
                    onChange={(e) => setCfgAddress(e.target.value)}
                    className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Téléphone principal
                  </label>
                  <PhoneInput value={cfgPhone} onChange={setCfgPhone} lang="fr" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Téléphone secondaire
                  </label>
                  <PhoneInput
                    value={cfgSecondaryPhone}
                    onChange={setCfgSecondaryPhone}
                    lang="fr"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    E-mail public
                  </label>
                  <input
                    type="email"
                    value={cfgEmail}
                    onChange={(e) => setCfgEmail(e.target.value)}
                    className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Numéro WhatsApp
                  </label>
                  <PhoneInput value={cfgWhatsapp} onChange={setCfgWhatsapp} lang="fr" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Devise active
                  </label>
                  <select
                    value={cfgCurrency}
                    onChange={(e) => setCfgCurrency(e.target.value as CurrencyCode)}
                    className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                  >
                    <option value="FC">Franc Congolais (FC)</option>
                    <option value="USD">Dollar US ($)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Taux USD → FC
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={20000}
                    value={cfgUsdRate}
                    onChange={(e) => setCfgUsdRate(e.target.value)}
                    className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm font-mono-tabular"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Pied de page des reçus
                  </label>
                  <input
                    type="text"
                    value={cfgFooter}
                    onChange={(e) => setCfgFooter(e.target.value)}
                    className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-[#F4EFE6] text-sm"
                  />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs uppercase tracking-[0.12em] text-[#ABA295]">
                    Couleur d’accent
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setCfgAccent(preset.value)}
                        className={`min-h-[36px] px-3 border text-xs inline-flex items-center gap-2 cursor-pointer ${
                          cfgAccent.toLowerCase() === preset.value.toLowerCase()
                            ? 'border-[#F4EFE6] text-[#F4EFE6]'
                            : 'border-white/[0.14] text-[#ABA295]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 shrink-0"
                          style={{ backgroundColor: preset.value }}
                        />
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={cfgSaving}
                  className="min-h-[44px] px-6 text-[#121110] text-xs uppercase tracking-[0.16em] font-semibold cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: accent }}
                >
                  {cfgSaving ? 'Enregistrement…' : 'Enregistrer les paramètres'}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Modale validation réservation */}
      {resvAction && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={submitReservationAction}
            className="bg-[#151412] border border-[#F59B0A]/35 max-w-md w-full p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-medium text-xl text-[#F4EFE6]">
                  {resvAction.status === 'confirmee'
                    ? 'Valider & transférer'
                    : 'Refuser la réservation'}
                </h3>
                <p className="text-xs text-[#ABA295] mt-1 font-mono-tabular">
                  {resvAction.reservation.reservationCode} · {resvAction.reservation.customerName}
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setResvAction(null)}
                className="h-9 w-9 border border-white/15 flex items-center justify-center text-[#ABA295] hover:text-[#F4EFE6] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resvAction.status === 'confirmee' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="mgr-waiter-select"
                  className="block text-xs font-medium text-[#F4EFE6]"
                >
                  Serveur destinataire {waiters.length > 0 ? '*' : ''}
                </label>
                <select
                  id="mgr-waiter-select"
                  required={waiters.length > 0}
                  value={selectedWaiterId}
                  onChange={(e) => setSelectedWaiterId(e.target.value)}
                  className="w-full min-h-[42px] px-3 border border-white/[0.14] bg-[#0E0D0C] text-sm text-[#F4EFE6]"
                >
                  {waiters.length === 0 && (
                    <option value="all">Équipe de salle</option>
                  )}
                  {waiters.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.fullName} ({w.matricule || w.username})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="mgr-resv-note"
                className="block text-xs font-medium text-[#F4EFE6]"
              >
                Note au client (optionnel)
              </label>
              <textarea
                id="mgr-resv-note"
                rows={3}
                maxLength={300}
                value={resvResponseNote}
                onChange={(e) => setResvResponseNote(e.target.value)}
                placeholder={
                  resvAction.status === 'confirmee'
                    ? 'Table prête en terrasse.'
                    : 'Créneau complet.'
                }
                className="w-full px-3 py-2 border border-white/[0.14] bg-[#0E0D0C] text-sm text-[#F4EFE6]"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setResvAction(null)}
                className="min-h-[40px] px-4 border border-white/15 text-xs text-[#C9C2B6] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={resvBusy}
                className={`min-h-[40px] px-5 text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                  resvAction.status === 'annulee'
                    ? 'bg-[#991B1B] text-[#FECACA]'
                    : 'text-[#121110]'
                }`}
                style={resvAction.status === 'confirmee' ? { backgroundColor: accent } : undefined}
              >
                {resvBusy
                  ? 'Envoi…'
                  : resvAction.status === 'confirmee'
                  ? 'Confirmer'
                  : 'Refuser'}
              </button>
            </div>
          </form>
        </div>
      )}

      {viewingReceiptOrder && (
        <ReceiptModal
          order={viewingReceiptOrder}
          restaurant={restaurant}
          lang="fr"
          autoPrint={autoPrintReceipt}
          onClose={() => {
            setViewingReceiptOrder(null);
            setAutoPrintReceipt(false);
          }}
        />
      )}

      {viewingVoucherResv && (
        <ReservationVoucherModal
          reservation={viewingVoucherResv}
          restaurant={restaurant}
          lang="fr"
          autoPrint={autoPrintVoucher}
          onClose={() => {
            setViewingVoucherResv(null);
            setAutoPrintVoucher(false);
          }}
        />
      )}
    </div>
  );
}
