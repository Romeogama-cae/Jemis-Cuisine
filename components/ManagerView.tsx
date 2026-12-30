'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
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
  EyeOff,
  ExternalLink,
  Star,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  CustomerReview,
  DailyClosing,
  ManagerReport,
  Order,
  PublicStaffUser,
  ReservationRequest,
  ReservationStatus,
  RestaurantConfig,
  StaffRole,
} from '@/lib/types';
import {
  formatDateTimeFr,
  formatMoney,
  MOBILE_MONEY_LABELS,
  ROLE_LABELS,
} from '@/lib/types';
import { useAuth } from '@/components/AuthContext';

interface ManagerViewProps {
  restaurant: RestaurantConfig;
  orders: Order[];
  closings?: DailyClosing[];
  liveRefreshKey?: number;
  onOpenRole?: (role: StaffRole) => void;
}

type ManagerTab = 'rapports' | 'reservations' | 'commentaires' | 'personnel';

export function ManagerView({
  restaurant,
  closings = [],
  liveRefreshKey,
  onOpenRole,
}: ManagerViewProps) {
  const { authFetch } = useAuth();
  const [tab, setTab] = useState<ManagerTab>('rapports');
  const [report, setReport] = useState<ManagerReport | null>(null);
  const [users, setUsers] = useState<PublicStaffUser[]>([]);
  const [reservations, setReservations] = useState<ReservationRequest[]>([]);
  const [waiters, setWaiters] = useState<{ id: string; fullName: string; username: string }[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newReservationAlert, setNewReservationAlert] = useState<ReservationRequest | null>(null);
  const seenReservationIdsRef = useRef<Set<string> | null>(null);

  // Modale validation + choix du serveur (ou refus avec note au client)
  const [resvAction, setResvAction] = useState<{
    reservation: ReservationRequest;
    status: ReservationStatus;
  } | null>(null);
  const [selectedWaiterId, setSelectedWaiterId] = useState<string>('all');
  const [resvResponseNote, setResvResponseNote] = useState('');
  const [resvBusy, setResvBusy] = useState(false);

  // Formulaire ajout compte employé
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('serveur');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffConfirmPassword, setNewStaffConfirmPassword] = useState('');
  const [resetTarget, setResetTarget] = useState<PublicStaffUser | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');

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
      const [repRes, usrRes, resvRes, revRes] = await Promise.all([
        authFetch('/api/staff/reports', { cache: 'no-store' }),
        authFetch('/api/staff/users', { cache: 'no-store' }),
        authFetch('/api/staff/reservations', { cache: 'no-store' }),
        authFetch('/api/staff/reviews', { cache: 'no-store' }),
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
      ])
        .then(async ([repRes, usrRes, resvRes, revRes]) => {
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
        })
        .catch(() => {
          // Hors ligne
        });
    };

    syncAll();

    // Filet de sécurité temps réel si le flux SSE est interrompu ou à l'ouverture de l'onglet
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
    }, 5000);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        syncAll();
      }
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
    setTimeout(() => setMessage((cur) => (cur === msg ? null : cur)), 3500);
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
            ? `Réservation confirmée, notifiée au client et transférée à ${confirmedName}.`
            : 'Réservation confirmée, notifiée au client et transférée à l’équipe de salle.'
          : 'Réservation refusée et client informé.'
      );
    } catch {
      setError('Erreur réseau lors de la mise à jour.');
    } finally {
      setResvBusy(false);
    }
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
        ? 'Commentaire validé et publié sur le site.'
        : action === 'reject'
        ? 'Commentaire masqué du site.'
        : 'Commentaire supprimé.'
    );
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
    flash(`Compte créé · Identifiant : ${j.user.username}`);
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
    flash(`Compte ${u.username} ${!u.isActive ? 'activé' : 'désactivé'}.`);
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
    flash(
      approvalStatus === 'approved'
        ? `Compte ${u.username} approuvé et activé.`
        : `Demande ${u.username} refusée.`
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
    flash(`Mot de passe mis à jour pour ${j.user.username}.`);
  };

  const sortedReservations = reservations.slice().sort((a, b) => {
    const rank = (r: ReservationRequest) =>
      r.status === 'en_attente' ? 0 : r.status === 'confirmee' ? 1 : 2;
    const diff = rank(a) - rank(b);
    if (diff !== 0) return diff;
    return b.createdAt.localeCompare(a.createdAt);
  });
  const pendingReservations = sortedReservations.filter((r) => r.status === 'en_attente');
  const pendingResCount = pendingReservations.length;
  const pendingReviewsCount = reviews.filter((r) => r.status === 'en_attente').length;
  const pendingStaffCount = users.filter((u) => (u.approvalStatus ?? 'approved') === 'pending').length;

  const sortedUsers = users.slice().sort((a, b) => {
    const rank = (u: PublicStaffUser) => {
      const s = u.approvalStatus ?? 'approved';
      if (s === 'pending') return 0;
      if (s === 'approved' && u.isActive) return 1;
      if (s === 'approved') return 2;
      return 3;
    };
    return rank(a) - rank(b);
  });

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#F59B0A] mb-1">
            Direction & pilotage
          </p>
          <h1 className="font-display font-medium text-3xl text-[#F4EFE6]">
            Espace gérant
          </h1>
          <p className="text-sm text-[#ABA295] mt-1">
            Suivi du site, validation des réservations et commentaires, et pilotage de l’équipe.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[11px] uppercase tracking-[0.14em] font-medium">
          <Link
            href="/"
            className="min-h-[40px] px-4 border border-white/[0.14] bg-[#151412] text-[#F4EFE6] hover:border-white/35 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#F59B0A]" />
            Site public
          </Link>
          <Link
            href="/client"
            className="min-h-[40px] px-4 border border-white/[0.14] bg-[#151412] text-[#F4EFE6] hover:border-white/35 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-[#F59B0A]" />
            Page commandes
          </Link>
        </div>
      </div>

      {/* Navigation épurée : uniquement l'essentiel */}
      <div className="no-print flex items-center gap-7 border-b border-white/[0.08] overflow-x-auto max-w-full">
        {(
          [
            ['rapports', 'Vue d’ensemble'],
            ['reservations', pendingResCount > 0 ? `Réservations (${pendingResCount})` : 'Réservations'],
            ['commentaires', pendingReviewsCount > 0 ? `Commentaires (${pendingReviewsCount})` : 'Commentaires'],
            ['personnel', pendingStaffCount > 0 ? `Équipe (${pendingStaffCount})` : 'Équipe'],
          ] as [ManagerTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`pb-3 text-[11px] uppercase tracking-[0.16em] border-b-2 -mb-px whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === key
                ? 'border-[#F59B0A] text-[#F4EFE6] font-semibold'
                : 'border-transparent text-[#ABA295] hover:text-[#F4EFE6]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {newReservationAlert && (
        <div className="no-print bg-[#2A241A] border border-[#F59B0A]/60 text-[#F8F1E4] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CalendarClock className="w-5 h-5 text-[#F59B0A] shrink-0 mt-0.5" />
            <div className="text-sm">
              <div className="font-semibold text-[#F7B733]">
                Nouvelle réservation reçue · {newReservationAlert.reservationCode}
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
              className="min-h-[36px] px-3.5 rounded-lg text-xs font-semibold text-[#121110] cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Voir les réservations
            </button>
            <button
              type="button"
              onClick={() => setNewReservationAlert(null)}
              className="min-h-[36px] px-3 rounded-lg text-xs text-[#C9C2B6] hover:text-[#F8F1E4] border border-[#F7B733]/20 cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
      {message && (
        <div className="no-print bg-[#182920] border border-[#2F7D57] text-[#BBF7D0] rounded-xl p-3 text-sm">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="no-print bg-[#331819] border border-[#991B1B] text-[#FECACA] rounded-xl p-3 text-sm">
          {error}
        </div>
      )}

      {/* 1. VUE D'ENSEMBLE */}
      {tab === 'rapports' && (
        <div className="space-y-6">
          {/* Chiffres clés & ventes du jour */}
          {report && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-4 space-y-1">
                  <div className="text-xs text-[#A89F92]">Ventes nettes du jour</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#F7B733]">
                    {formatMoney(report.salesNetMinor, report.currency)}
                  </div>
                  <div className="text-xs text-[#A89F92]">
                    {report.paidCount} commande{report.paidCount > 1 ? 's' : ''} payée{report.paidCount > 1 ? 's' : ''}
                  </div>
                </div>

                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-4 space-y-1">
                  <div className="text-xs text-[#A89F92]">Temps moyen préparation</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#F7B733]">
                    {report.avgPrepMinutes !== null ? `${report.avgPrepMinutes} min` : '—'}
                  </div>
                  <div className="text-xs text-[#A89F92]">Validation → Prête</div>
                </div>

                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-4 space-y-1">
                  <div className="text-xs text-[#A89F92]">Temps moyen service</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#F7B733]">
                    {report.avgServiceMinutes !== null ? `${report.avgServiceMinutes} min` : '—'}
                  </div>
                  <div className="text-xs text-[#A89F92]">Prête → Servie</div>
                </div>

                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-4 space-y-1">
                  <div className="text-xs text-[#A89F92]">Annulations / Refus</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#F7B733]">
                    {report.cancelledCount} / {report.refusedCount}
                  </div>
                  <div className="text-xs text-[#A89F92]">
                    {formatMoney(report.cancelledAmountMinor, report.currency)} annulés
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-4">
                  <h2 className="font-display font-semibold text-base">Ventes par heure</h2>
                  {report.hourlySales.length === 0 ? (
                    <p className="text-sm text-[#A89F92] py-10 text-center">
                      Pas encore de ventes encaissées aujourd’hui.
                    </p>
                  ) : (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={report.hourlySales}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(247,183,51,0.12)" />
                          <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#A89F92' }} />
                          <YAxis tick={{ fontSize: 12, fill: '#A89F92' }} />
                          <Tooltip
                            formatter={(value: unknown) =>
                              formatMoney(Number(value) || 0, report.currency)
                            }
                          />
                          <Bar dataKey="totalMinor" name="Ventes" fill={accent} radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-4">
                  <h2 className="font-display font-semibold text-base">Encaissements</h2>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between pb-2 border-b border-[#F7B733]/10">
                      <span className="text-[#A89F92]">Espèces</span>
                      <span className="font-mono-tabular font-semibold">
                        {formatMoney(report.cashTotalMinor, report.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between pb-2 border-b border-[#F7B733]/10">
                      <span className="text-[#A89F92]">Mobile Money (total)</span>
                      <span className="font-mono-tabular font-semibold">
                        {formatMoney(report.mobileMoneyTotalMinor, report.currency)}
                      </span>
                    </div>
                    {Object.entries(MOBILE_MONEY_LABELS).map(([k, label]) => {
                      const val =
                        report.mobileMoneyByProvider[k as keyof typeof MOBILE_MONEY_LABELS] || 0;
                      if (!val) return null;
                      return (
                        <div key={k} className="flex justify-between text-xs pl-3 text-[#A89F92]">
                          <span>{label}</span>
                          <span className="font-mono-tabular">{formatMoney(val, report.currency)}</span>
                        </div>
                      );
                    })}
                  </div>

                  <h3 className="font-display font-semibold text-sm pt-2">Plats les plus vendus</h3>
                  <ul className="space-y-2 text-xs">
                    {report.topItems.map((it) => (
                      <li key={it.name} className="flex justify-between gap-2">
                        <span className="truncate">
                          {it.quantity}× {it.name}
                        </span>
                        <span className="font-mono-tabular shrink-0">
                          {formatMoney(it.revenueMinor, report.currency)}
                        </span>
                      </li>
                    ))}
                    {report.topItems.length === 0 && (
                      <li className="text-[#A89F92]">Aucune donnée encore.</li>
                    )}
                  </ul>
                </div>
              </div>

              {report.cancellations.length > 0 && (
                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-3">
                  <h2 className="font-display font-semibold text-base">
                    Journal d’annulations
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-[#F7B733]/14 text-[#A89F92]">
                        <tr>
                          <th className="py-2 pr-4 font-medium">Date</th>
                          <th className="py-2 pr-4 font-medium">Commande</th>
                          <th className="py-2 pr-4 font-medium">Auteur</th>
                          <th className="py-2 pr-4 font-medium">Motif</th>
                          <th className="py-2 text-right font-medium">Montant</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F7B733]/10">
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
                <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display font-semibold text-base text-[#F7B733]">
                      Clôtures de caisse ({closings.length})
                    </h2>
                    {onOpenRole && (
                      <button
                        type="button"
                        onClick={() => onOpenRole('caisse')}
                        className="text-xs font-medium text-[#F7B733] hover:underline cursor-pointer"
                      >
                        Ouvrir la caisse
                      </button>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-[#F7B733]/14 text-[#A89F92]">
                        <tr>
                          <th className="py-2 pr-4 font-medium">Date</th>
                          <th className="py-2 pr-4 font-medium">Auteur</th>
                          <th className="py-2 pr-4 font-medium text-right">Espèces attendues</th>
                          <th className="py-2 pr-4 font-medium text-right">Espèces déclarées</th>
                          <th className="py-2 pr-4 font-medium text-right">Écart</th>
                          <th className="py-2 pr-4 font-medium text-right">Mobile Money</th>
                          <th className="py-2 text-right font-medium">Total net</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F7B733]/10">
                        {closings.map((c) => (
                          <tr key={c.id}>
                            <td className="py-2.5 pr-4 font-mono-tabular">
                              {formatDateTimeFr(c.closedAt)}
                            </td>
                            <td className="py-2.5 pr-4">
                              <div>{c.closedByName}</div>
                              {c.notes && (
                                <div className="text-[11px] text-[#A89F92]">{c.notes}</div>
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
            </>
          )}
        </div>
      )}

      {/* 2. RÉSERVATIONS DU SITE */}
      {tab === 'reservations' && (
        <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-semibold text-lg text-[#F7B733]">
                Réservations ({reservations.length})
              </h2>
              <p className="text-xs text-[#A89F92] mt-0.5">
                Toutes les demandes clients arrivent ici. Validez-les pour informer le client et les transférer au serveur choisi.
              </p>
            </div>
            <Link
              href="/#reservation"
              className="text-xs font-medium text-[#F7B733] hover:underline inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Voir la section sur le site
            </Link>
          </div>
          {reservations.length === 0 ? (
            <p className="text-sm text-[#A89F92]">Aucune demande de réservation reçue pour le moment.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#F7B733]/14 text-xs text-[#A89F92]">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Réf.</th>
                    <th className="py-2.5 pr-4 font-medium">Client</th>
                    <th className="py-2.5 pr-4 font-medium">Date & heure</th>
                    <th className="py-2.5 pr-4 font-medium">Pers. / Espace</th>
                    <th className="py-2.5 pr-4 font-medium">Statut & serveur</th>
                    <th className="py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F7B733]/10">
                  {sortedReservations.map((r) => (
                    <tr
                      key={r.id}
                      className={r.status === 'en_attente' ? 'bg-[#2A241A]/35' : undefined}
                    >
                      <td className="py-3 pr-4 pl-2 font-mono-tabular text-xs">
                        <div className="font-semibold text-[#F7B733]">{r.reservationCode}</div>
                        <div className="text-[11px] text-[#A89F92] mt-0.5">
                          {formatDateTimeFr(r.createdAt)}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{r.customerName}</div>
                        <div className="text-xs font-mono-tabular text-[#A89F92]">
                          {r.customerPhone}
                        </div>
                        {r.customerEmail && (
                          <div className="text-xs text-[#A89F92]">{r.customerEmail}</div>
                        )}
                        {r.notes && (
                          <div className="text-xs text-[#C9C2B6] mt-1">« {r.notes} »</div>
                        )}
                        {r.responseNote && (
                          <div className="text-[11px] text-[#F7B733] mt-1">
                            Note client : {r.responseNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular text-xs">
                        {r.date} à {r.time}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {r.partySize} pers. · {r.zone}
                      </td>
                      <td className="py-3 pr-4 text-xs space-y-1">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full border ${
                            r.status === 'confirmee'
                              ? 'bg-[#182920] border-[#2F7D57] text-[#86EFAC]'
                              : r.status === 'annulee'
                              ? 'bg-[#331819] border-[#991B1B] text-[#FCA5A5]'
                              : 'bg-[#2A241A] border-[#F59B0A]/50 text-[#F7B733]'
                          }`}
                        >
                          {r.status === 'confirmee'
                            ? 'Confirmée'
                            : r.status === 'annulee'
                            ? 'Refusée'
                            : 'En attente'}
                        </span>
                        {r.status === 'confirmee' && (
                          <div className="space-y-1">
                            <div className="text-[11px] text-[#C9C2B6] flex items-center gap-1">
                              <UserCheck className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
                              <span>
                                {r.assignedWaiterName
                                  ? `Transférée à ${r.assignedWaiterName}`
                                  : 'Transférée à tous les serveurs'}
                              </span>
                            </div>
                            {r.voucherCode && (
                              <div className="font-mono-tabular text-[10px] text-[#F7B733]">
                                {r.voucherType === 'bon_paiement' ? 'Bon paiement' : 'Bon confirmation'} : {r.voucherCode}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => openResvModal(r, 'confirmee')}
                            className={`min-h-[34px] px-3 rounded-lg text-xs cursor-pointer ${
                              r.status === 'confirmee'
                                ? 'border border-[#F7B733]/35 text-[#F7B733] hover:bg-[#2A241A]'
                                : 'font-semibold text-[#121110]'
                            }`}
                            style={r.status === 'confirmee' ? undefined : { backgroundColor: accent }}
                          >
                            {r.status === 'confirmee' ? 'Changer serveur' : 'Valider & transférer'}
                          </button>
                          {r.status !== 'annulee' && (
                            <button
                              type="button"
                              onClick={() => openResvModal(r, 'annulee')}
                              className="min-h-[34px] px-3 rounded-lg text-xs border border-[#991B1B]/70 text-[#FCA5A5] cursor-pointer"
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

      {/* 3. COMMENTAIRES CLIENTS (VALIDATION PATRON -> PUBLIÉS SUR /) */}
      {tab === 'commentaires' && (
        <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-semibold text-lg text-[#F7B733]">
                Commentaires clients ({reviews.length})
              </h2>
              <p className="text-xs text-[#A89F92] mt-0.5">
                Les commentaires validés apparaissent immédiatement sur la page d’accueil.
              </p>
            </div>
            <Link
              href="/#commentaires"
              className="text-xs font-medium text-[#F7B733] hover:underline inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Voir sur le site
            </Link>
          </div>

          {reviews.length === 0 ? (
            <p className="text-sm text-[#A89F92]">
              Aucun commentaire client reçu pour le moment.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-[#121110] border border-[#F7B733]/12 rounded-xl p-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full border ${
                          rev.status === 'approuve'
                            ? 'bg-[#182920] border-[#2F7D57] text-[#86EFAC]'
                            : rev.status === 'rejete'
                            ? 'bg-[#331819] border-[#991B1B] text-[#FCA5A5]'
                            : 'bg-[#2A241A] border-[#F59B0A]/50 text-[#F7B733]'
                        }`}
                      >
                        {rev.status === 'approuve'
                          ? 'Publié'
                          : rev.status === 'rejete'
                          ? 'Masqué / Rejeté'
                          : 'En attente'}
                      </span>
                      <span
                        className="inline-flex items-center gap-0.5"
                        aria-label={`Note ${rev.rating} sur 5`}
                      >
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
                      <span className="font-medium text-[#F7B733]">
                        {rev.isAnonymous || !rev.authorName ? 'Client anonyme' : rev.authorName}
                      </span>
                      <span className="text-[#8C8377] font-mono-tabular">
                        {formatDateTimeFr(rev.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-[#EFEAE2] leading-relaxed whitespace-pre-line break-words">
                      {rev.comment}
                    </p>
                    {rev.reviewedBy && rev.reviewedAt && (
                      <div className="text-[11px] text-[#8C8377]">
                        Décision de {rev.reviewedBy} le {formatDateTimeFr(rev.reviewedAt)}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rev.status !== 'approuve' && (
                      <button
                        type="button"
                        onClick={() => moderateReview(rev.id, 'approve')}
                        className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-[#121110] inline-flex items-center gap-1.5 cursor-pointer"
                        style={{ backgroundColor: accent }}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Valider & publier
                      </button>
                    )}
                    {rev.status !== 'rejete' && (
                      <button
                        type="button"
                        onClick={() => moderateReview(rev.id, 'reject')}
                        className="min-h-[36px] px-3 rounded-lg text-xs font-medium border border-[#991B1B]/70 text-[#FCA5A5] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        {rev.status === 'approuve' ? 'Masquer' : 'Rejeter'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => moderateReview(rev.id, 'delete')}
                      className="min-h-[36px] px-3 rounded-lg text-xs font-medium border border-white/15 text-[#A89F92] hover:text-[#FECACA] hover:border-[#991B1B]/70 inline-flex items-center gap-1.5 cursor-pointer"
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

      {/* 4. ÉQUIPE & APPROBATION DES COMPTES */}
      {tab === 'personnel' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddUser}
            className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          >
            <input
              required
              type="text"
              placeholder="Nom complet"
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              className="min-h-[42px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
            />
            <select
              value={newStaffRole}
              onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
              className="min-h-[42px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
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
              className="min-h-[42px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
            />
            <input
              type="tel"
              placeholder={newStaffRole === 'livreur' ? 'Téléphone livreur (recommandé)' : 'Téléphone (optionnel)'}
              value={newStaffPhone}
              onChange={(e) => setNewStaffPhone(e.target.value)}
              className="min-h-[42px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
            />
            <input
              required
              type="password"
              minLength={6}
              placeholder="Mot de passe (6+ car.)"
              value={newStaffPassword}
              onChange={(e) => setNewStaffPassword(e.target.value)}
              className="min-h-[42px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
            />
            <input
              required
              type="password"
              minLength={6}
              placeholder="Confirmer le mot de passe"
              value={newStaffConfirmPassword}
              onChange={(e) => setNewStaffConfirmPassword(e.target.value)}
              className="min-h-[42px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl text-[#121110] text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Créer le compte
            </button>
          </form>

          <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-[#F7B733]/14 text-xs text-[#A89F92]">
                <tr>
                  <th className="py-3 px-4 font-medium">Nom</th>
                  <th className="py-3 px-4 font-medium">Identifiant</th>
                  <th className="py-3 px-4 font-medium">E-mail</th>
                  <th className="py-3 px-4 font-medium">Rôle</th>
                  <th className="py-3 px-4 font-medium">Statut</th>
                  <th className="py-3 px-4 font-medium">Poste</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F7B733]/10">
                {sortedUsers.map((u) => {
                  const status = u.approvalStatus ?? 'approved';
                  return (
                    <tr key={u.id}>
                      <td className="py-3 px-4 font-medium">{u.fullName}</td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-[#F7B733]">
                        {u.username}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#A89F92]">
                        <div>{u.email || '—'}</div>
                        {u.phone && <div className="font-mono-tabular text-[11px] text-[#F7B733]/80">{u.phone}</div>}
                      </td>
                      <td className="py-3 px-4 text-xs">{ROLE_LABELS[u.role]}</td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {status === 'pending' && (
                          <span className="inline-flex px-2.5 py-1 rounded-full bg-[#3A2B14] text-[#FCD34D] border border-[#B45309]/60 font-semibold">
                            En attente
                          </span>
                        )}
                        {status === 'rejected' && (
                          <span className="inline-flex px-2.5 py-1 rounded-full bg-[#331819] text-[#FCA5A5] border border-[#991B1B]/60 font-semibold">
                            Refusé
                          </span>
                        )}
                        {status === 'approved' && (
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full border font-semibold ${
                              u.isActive
                                ? 'bg-[#182920] text-[#86EFAC] border-[#2F7D57]/60'
                                : 'bg-[#22201D] text-[#A89F92] border-[#F7B733]/14'
                            }`}
                          >
                            {u.isActive ? 'Approuvé' : 'Désactivé'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {onOpenRole && u.role !== 'gerant' ? (
                          <button
                            type="button"
                            onClick={() => onOpenRole(u.role)}
                            className="font-mono-tabular hover:underline cursor-pointer"
                            style={{ color: accent }}
                          >
                            /{u.role}
                          </button>
                        ) : (
                          <Link
                            href={`/${u.role}`}
                            className="font-mono-tabular hover:underline"
                            style={{ color: accent }}
                          >
                            /{u.role}
                          </Link>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {status === 'pending' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => updateUserApproval(u, 'approved')}
                                className="min-h-[34px] px-3 rounded-lg text-xs font-semibold bg-[#182920] text-[#86EFAC] border border-[#2F7D57]/60 hover:bg-[#1E3528] cursor-pointer"
                              >
                                Approuver
                              </button>
                              <button
                                type="button"
                                onClick={() => updateUserApproval(u, 'rejected')}
                                className="min-h-[34px] px-3 rounded-lg text-xs font-semibold bg-[#331819] text-[#FCA5A5] border border-[#991B1B]/60 hover:bg-[#421E20] cursor-pointer"
                              >
                                Refuser
                              </button>
                            </>
                          ) : status === 'rejected' ? (
                            <button
                              type="button"
                              onClick={() => updateUserApproval(u, 'approved')}
                              className="min-h-[34px] px-3 rounded-lg text-xs font-semibold bg-[#182920] text-[#86EFAC] border border-[#2F7D57]/60 hover:bg-[#1E3528] cursor-pointer"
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
                                className="min-h-[34px] px-3 rounded-lg text-xs font-medium border border-[#F7B733]/18 text-[#EFEAE2] hover:bg-white/5 cursor-pointer"
                              >
                                Mot de passe
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleUserActive(u)}
                                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                                  u.isActive
                                    ? 'bg-[#22201D] text-[#A89F92] border-[#F7B733]/14 hover:bg-white/5'
                                    : 'bg-[#182920] text-[#86EFAC] border-[#2F7D57]/60'
                                }`}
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
              className="bg-[#1A1917] border border-[#F7B733]/25 rounded-2xl p-5 flex flex-wrap items-end gap-3"
            >
              <div className="flex-1 min-w-[200px] space-y-1">
                <label className="text-xs font-semibold text-[#F7B733]">
                  Nouveau mot de passe pour {resetTarget.fullName} ({resetTarget.username})
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                  placeholder="Minimum 6 caractères"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
                />
              </div>
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl text-[#121110] text-sm font-semibold cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                Enregistrer
              </button>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="min-h-[42px] px-4 rounded-xl border border-[#F7B733]/20 text-sm text-[#EFEAE2] cursor-pointer"
              >
                Annuler
              </button>
            </form>
          )}
        </div>
      )}

      {/* Modale de validation & choix du serveur / refus réservation */}
      {resvAction && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={submitReservationAction}
            className="bg-[#1A1917] border border-[#F7B733]/35 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-[#F7B733]">
                  {resvAction.status === 'confirmee'
                    ? 'Valider & transférer la réservation'
                    : 'Refuser la réservation'}
                </h3>
                <p className="text-xs text-[#A8A095] mt-1">
                  {resvAction.reservation.reservationCode} · {resvAction.reservation.customerName} ({resvAction.reservation.partySize} pers. le {resvAction.reservation.date} à {resvAction.reservation.time})
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setResvAction(null)}
                className="h-9 w-9 rounded-lg border border-white/15 flex items-center justify-center text-[#A8A095] hover:text-[#F8F1E4] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resvAction.status === 'confirmee' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="mgr-waiter-select"
                  className="block text-xs font-medium text-[#EFEAE2]"
                >
                  Choisir le serveur destinataire {waiters.length > 0 ? '*' : ''}
                </label>
                <select
                  id="mgr-waiter-select"
                  required={waiters.length > 0}
                  value={selectedWaiterId}
                  onChange={(e) => setSelectedWaiterId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/25 bg-[#121110] text-sm text-[#EFEAE2] focus:outline-none focus:border-[#F59B0A]"
                >
                  {waiters.length === 0 && (
                    <option value="all">
                      Équipe de salle (aucun compte serveur actif)
                    </option>
                  )}
                  {waiters.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.fullName} (@{w.username})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#A89F92]">
                  {resvAction.reservation.paymentChoice === 'express'
                    ? 'Un bon de paiement avec QR code et identifiant unique sera généré pour le client.'
                    : 'Un bon de confirmation de réservation avec QR code sera généré pour le client.'}{' '}
                  Le serveur choisi recevra immédiatement cette réservation dans son espace.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="mgr-resv-note"
                className="block text-xs font-medium text-[#EFEAE2]"
              >
                {resvAction.status === 'confirmee'
                  ? 'Message affiché au client & au serveur (optionnel)'
                  : 'Motif communiqué au client (optionnel)'}
              </label>
              <textarea
                id="mgr-resv-note"
                rows={3}
                maxLength={300}
                value={resvResponseNote}
                onChange={(e) => setResvResponseNote(e.target.value)}
                placeholder={
                  resvAction.status === 'confirmee'
                    ? 'Ex. Table préparée en terrasse, merci d’arriver 10 min avant.'
                    : 'Ex. Créneau complet, merci de choisir un autre horaire.'
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#F7B733]/25 bg-[#121110] text-sm text-[#EFEAE2] placeholder:text-[#7D766B] focus:outline-none focus:border-[#F59B0A]"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setResvAction(null)}
                className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs text-[#C9C2B6] hover:text-[#F8F1E4] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={resvBusy}
                className={`min-h-[42px] px-5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                  resvAction.status === 'annulee'
                    ? 'bg-[#991B1B] text-[#FECACA]'
                    : 'text-[#121110]'
                }`}
                style={resvAction.status === 'confirmee' ? { backgroundColor: accent } : undefined}
              >
                {resvBusy
                  ? 'Envoi…'
                  : resvAction.status === 'confirmee'
                  ? 'Valider & transférer'
                  : 'Confirmer le refus'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
