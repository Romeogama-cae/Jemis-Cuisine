'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChefHat,
  ClipboardCheck,
  CreditCard,
  LayoutDashboard,
  Lock,
  LogOut,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { EDITORIAL_EASE } from '@/components/MotionPrimitives';
import type {
  BootstrapPayload,
  DailyClosing,
  Order,
  StaffRole,
} from '@/lib/types';
import { ROLE_LABELS } from '@/lib/types';
import { useAuth } from '@/components/AuthContext';
import { BrandMark } from '@/components/BrandMark';
import { BrandThemeSync } from '@/components/BrandThemeSync';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { WaiterView } from '@/components/WaiterView';
import { KitchenView } from '@/components/KitchenView';
import { CashierView } from '@/components/CashierView';
import { ManagerView } from '@/components/ManagerView';
import { DriverView } from '@/components/DriverView';
import { PhoneInput } from '@/components/PhoneInput';

const ALL_ROLES: StaffRole[] = ['serveur', 'cuisine', 'caisse', 'livreur', 'gerant'];

const ROLE_META: Record<
  StaffRole,
  { path: string; description: string; icon: React.ComponentType<{ className?: string }> }
> = {
  serveur: {
    path: '/serveur',
    description: 'Validation des commandes QR, prise de commande en salle et suivi des plats prêts.',
    icon: ClipboardCheck,
  },
  cuisine: {
    path: '/cuisine',
    description: 'Écran de préparation FIFO avec temps d’attente, alerte sonore et bouton prête.',
    icon: ChefHat,
  },
  caisse: {
    path: '/caisse',
    description: 'Encaissement espèces/Mobile Money, reçus non normalisés et clôture de journée.',
    icon: CreditCard,
  },
  livreur: {
    path: '/livreur',
    description: 'Prise en charge des commandes en livraison, itinéraire GPS et contact direct avec le client.',
    icon: Truck,
  },
  gerant: {
    path: '/gerant',
    description: 'Tableau de bord, réservations du site, validation des commentaires et gestion de l’équipe.',
    icon: LayoutDashboard,
  },
};

export function StaffPortal({
  initialView,
  lockedRole,
}: {
  initialView?: StaffRole;
  lockedRole?: StaffRole;
}) {
  const { user, token, setSession, clearSession, authFetch } = useAuth();
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [closings, setClosings] = useState<DailyClosing[]>([]);
  const [activeView, setActiveView] = useState<StaffRole>(lockedRole || initialView || 'serveur');
  const [loginRole, setLoginRole] = useState<StaffRole>(lockedRole || initialView || 'serveur');
  const [sseConnected, setSseConnected] = useState(true);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [staffRefreshKey, setStaffRefreshKey] = useState(0);

  // Formulaire de création de compte
  const [setupName, setSetupName] = useState('');
  const [setupRole, setSetupRole] = useState<StaffRole>(lockedRole || initialView || 'gerant');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPhone, setSetupPhone] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupBusy, setSetupBusy] = useState(false);
  const [createdIdentifier, setCreatedIdentifier] = useState<string | null>(null);
  const [pendingRegistration, setPendingRegistration] = useState<{
    matricule: string;
    fullName: string;
    role: StaffRole;
  } | null>(null);

  // Formulaire de connexion
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      if (res.ok) {
        const payload = (await res.json()) as BootstrapPayload;
        setBootstrap(payload);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStaffData = useCallback(async () => {
    if (!token || !user) return;
    try {
      const ordRes = await authFetch('/api/staff/orders', { cache: 'no-store' });
      if (ordRes.ok) {
        const j = await ordRes.json();
        setOrders(j.orders || []);
      }
      if (user.role === 'caisse' || user.role === 'gerant') {
        const clRes = await authFetch('/api/staff/closing', { cache: 'no-store' });
        if (clRes.ok) {
          const j = await clRes.json();
          setClosings(j.closings || []);
        }
      }
    } catch {
      // Hors ligne
    }
  }, [token, user, authFetch]);

  useEffect(() => {
    let active = true;
    fetch('/api/bootstrap', { cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<BootstrapPayload>) : null))
      .then((payload) => {
        if (active && payload) setBootstrap(payload);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const targetRole = lockedRole || loginRole;

  // Vérification si l'utilisateur connecté correspond à la page demandée
  const roleMismatch = Boolean(
    user && lockedRole && user.role !== lockedRole && user.role !== 'gerant'
  );

  const effectiveView: StaffRole = user
    ? user.role === 'gerant'
      ? lockedRole || activeView
      : user.role
    : targetRole;

  useEffect(() => {
    if (!token || !user) return;
    let active = true;
    authFetch('/api/staff/orders', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (active && j) setOrders(j.orders || []);
      })
      .catch(() => {});
    if (user.role === 'caisse' || user.role === 'gerant') {
      authFetch('/api/staff/closing', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (active && j) setClosings(j.closings || []);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [token, user, authFetch]);

  // Flux temps réel SSE authentifié via ticket à usage unique (aucun Bearer en URL)
  useEffect(() => {
    if (!token || !user) return;
    let closed = false;
    let es: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = async () => {
      try {
        const res = await authFetch('/api/auth/sse-ticket', { method: 'POST' });
        if (!res.ok || closed) {
          setSseConnected(false);
          return;
        }
        const { ticket } = (await res.json()) as { ticket: string };
        if (closed) return;

        es = new EventSource(`/api/events?ticket=${encodeURIComponent(ticket)}`);
        es.onopen = () => setSseConnected(true);
        es.onerror = () => {
          setSseConnected(false);
          es?.close();
          if (!closed) {
            retryTimer = setTimeout(connect, 4000);
          }
        };
        es.onmessage = (evt) => {
          try {
            const payload = JSON.parse(evt.data) as { type: string };
            if (payload.type === 'connected') {
              setSseConnected(true);
            } else if (
              payload.type === 'order_created' ||
              payload.type === 'order_updated' ||
              payload.type === 'closing_created'
            ) {
              loadStaffData();
              setStaffRefreshKey((k) => k + 1);
            } else if (
              payload.type === 'menu_updated' ||
              payload.type === 'config_updated' ||
              payload.type === 'tables_updated'
            ) {
              loadBootstrap();
            } else if (
              payload.type === 'staff_updated' ||
              payload.type === 'reviews_updated' ||
              payload.type === 'reservations_updated' ||
              payload.type === 'inquiries_updated'
            ) {
              setStaffRefreshKey((k) => k + 1);
            }
          } catch {
            // Ping ignoré
          }
        };
      } catch {
        setSseConnected(false);
        if (!closed) {
          retryTimer = setTimeout(connect, 4000);
        }
      }
    };

    connect();

    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadStaffData();
      }
    }, 5000);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        loadStaffData();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      clearInterval(poll);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      es?.close();
    };
  }, [token, user, authFetch, loadStaffData, loadBootstrap]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    if (setupPassword !== setupConfirmPassword) {
      setSetupError('Les mots de passe ne correspondent pas.');
      return;
    }
    setSetupBusy(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: setupName.trim(),
          role: setupRole,
          email: setupEmail.trim(),
          phone: setupPhone.trim() || undefined,
          password: setupPassword,
          confirmPassword: setupConfirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSetupError(json.error || 'Échec de la création du compte.');
        return;
      }

      if (json.pendingApproval) {
        const assignedMatricule = json.user.matricule || json.user.username.toUpperCase();
        setPendingRegistration({
          matricule: assignedMatricule,
          fullName: json.user.fullName,
          role: json.user.role,
        });
        setLoginUsername(assignedMatricule);
        setSetupName('');
        setSetupEmail('');
        setSetupPhone('');
        setSetupPassword('');
        setSetupConfirmPassword('');
        await loadBootstrap();
        return;
      }

      setSession(json.token, json.user);
      setActiveView(json.user.role);
      setCreatedIdentifier(json.user.matricule || json.user.username.toUpperCase());
      setSetupPassword('');
      setSetupConfirmPassword('');
      await loadBootstrap();
    } catch {
      setSetupError('Erreur de connexion au serveur.');
    } finally {
      setSetupBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
          expectedRole: targetRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.error || 'Identifiant ou mot de passe incorrect.');
        return;
      }
      setSession(json.token, json.user);
      setActiveView(json.user.role);
      setLoginPassword('');
    } catch {
      setLoginError('Erreur de connexion au serveur.');
    } finally {
      setLoginBusy(false);
    }
  };

  if (loading || !bootstrap) {
    return (
      <div className="min-h-screen bg-[#0E0D0C] flex items-center justify-center p-6 text-sm text-[#ABA295]">
        Chargement de l’espace équipe…
      </div>
    );
  }

  const { restaurant } = bootstrap;
  const accent = restaurant.accentColor || '#F59B0A';
  const isKitchenDark = Boolean(user && !roleMismatch && effectiveView === 'cuisine');
  const RoleIcon = ROLE_META[targetRole].icon;

  // Écran non authentifié (première configuration OU connexion stricte par poste)
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0E0D0C] flex flex-col">
        <BrandThemeSync accentColor={accent} />
        <header className="h-[72px] px-4 sm:px-6 border-b border-white/[0.08] bg-[#0E0D0C]/95 backdrop-blur-md flex items-center justify-between gap-6">
          <Link href="/" className="shrink-0">
            <BrandMark restaurant={restaurant} size="sm" />
          </Link>
          <div className="flex items-center gap-6 text-[11px] uppercase tracking-[0.16em] font-medium">
            <Link href="/" className="text-[#ABA295] hover:text-[#F4EFE6] transition-colors whitespace-nowrap">
              Site public
            </Link>
            <Link href="/client" className="text-[#ABA295] hover:text-[#F4EFE6] transition-colors whitespace-nowrap">
              Commander
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-[#151412] border border-white/[0.1] max-w-lg w-full p-6 sm:p-9 space-y-6 shadow-2xl shadow-black/50">
            {authMode === 'login' ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-5 border-b border-white/[0.1] gap-y-1">
                  {ALL_ROLES.map((r) => {
                    const active = targetRole === r;
                    if (lockedRole) {
                      return (
                        <Link
                          key={r}
                          href={ROLE_META[r].path}
                          className={`min-h-[40px] px-2 text-[11px] uppercase tracking-[0.1em] border-b-2 -mb-px flex items-center justify-center whitespace-nowrap transition-colors ${
                            active
                              ? 'border-[#F59B0A] text-[#F4EFE6] font-semibold'
                              : 'border-transparent text-[#ABA295] hover:text-[#F4EFE6]'
                          }`}
                        >
                          {ROLE_LABELS[r]}
                        </Link>
                      );
                    }
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setLoginRole(r);
                          setLoginError(null);
                        }}
                        className={`min-h-[40px] px-2 text-[11px] uppercase tracking-[0.1em] border-b-2 -mb-px flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F59B0A] text-[#F4EFE6] font-semibold'
                            : 'border-transparent text-[#ABA295] hover:text-[#F4EFE6]'
                        }`}
                      >
                        {ROLE_LABELS[r]}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#F59B0A]">
                    <RoleIcon className="w-3.5 h-3.5" />
                    <span>{ROLE_LABELS[targetRole]}</span>
                  </div>
                  <h1 className="font-display font-medium text-3xl text-[#F4EFE6]">
                    Connexion équipe
                  </h1>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="login-user" className="text-xs font-semibold text-[#F7B733]">
                      Numéro matricule ou e-mail
                    </label>
                    <input
                      id="login-user"
                      required
                      type="text"
                      autoComplete="username"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="Ex. MAT-GER-7K3M9Q"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm font-mono-tabular"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="login-pass" className="text-xs font-semibold text-[#F7B733]">
                      Mot de passe
                    </label>
                    <input
                      id="login-pass"
                      required
                      type="password"
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
                    />
                  </div>

                  {loginError && (
                    <div role="alert" className="bg-[#331819] border border-[#991B1B] text-[#FECACA] rounded-xl p-3 text-xs leading-relaxed">
                      {loginError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loginBusy}
                    className="btn-gold w-full min-h-[48px] text-[11px] uppercase tracking-[0.18em] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {loginBusy ? 'Connexion…' : 'Se connecter'}
                  </button>
                </form>

                <p className="text-xs text-center text-[#A89F92]">
                  Pas encore de compte ?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setLoginError(null);
                      setSetupError(null);
                      setPendingRegistration(null);
                    }}
                    className="font-semibold text-[#F7B733] hover:underline cursor-pointer"
                  >
                    Créer un compte
                  </button>
                </p>
              </>
            ) : pendingRegistration ? (
              <div className="space-y-5 text-center">
                <div className="space-y-2">
                  <h1 className="font-display font-semibold text-2xl text-[#F7B733]">
                    Compte en attente
                  </h1>
                  <p className="text-sm text-[#A89F92] leading-relaxed">
                    Votre compte <strong className="text-[#F8F1E4]">{pendingRegistration.fullName}</strong> ({ROLE_LABELS[pendingRegistration.role]}) a été enregistré.
                  </p>
                </div>

                <div className="bg-[#121110] border border-[#F7B733]/25 rounded-xl p-4 space-y-1">
                  <div className="text-xs text-[#A89F92]">Votre numéro matricule unique</div>
                  <div className="font-mono-tabular text-xl font-bold tracking-wider text-[#F7B733]">
                    {pendingRegistration.matricule}
                  </div>
                </div>

                <p className="text-xs text-[#FCD34D] leading-relaxed">
                  Conservez ce matricule : dès validation par le gérant, utilisez-le avec votre mot de passe.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setPendingRegistration(null);
                    setAuthMode('login');
                    setLoginError(null);
                  }}
                  className="w-full min-h-[48px] rounded-full text-[#121110] text-sm font-semibold cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  Retour à la connexion
                </button>
              </div>
            ) : (
              <>
                <div>
                  <h1 className="font-display font-semibold text-2xl text-[#F7B733]">
                    Créer un compte
                  </h1>
                </div>

                <form onSubmit={handleSetup} className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="setup-name" className="text-xs font-semibold text-[#F7B733]">
                      Nom complet
                    </label>
                    <input
                      id="setup-name"
                      required
                      type="text"
                      value={setupName}
                      onChange={(e) => setSetupName(e.target.value)}
                      placeholder="Ex. Marie Kabongo"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="setup-role" className="text-xs font-semibold text-[#F7B733]">
                      Rôle
                    </label>
                    <select
                      id="setup-role"
                      required
                      value={setupRole}
                      onChange={(e) => setSetupRole(e.target.value as StaffRole)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="setup-email" className="text-xs font-semibold text-[#F7B733]">
                      Adresse e-mail
                    </label>
                    <input
                      id="setup-email"
                      required
                      type="email"
                      autoComplete="email"
                      value={setupEmail}
                      onChange={(e) => setSetupEmail(e.target.value)}
                      placeholder="Ex. nom@jemiscuisine.com"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="setup-phone" className="text-xs font-semibold text-[#F7B733]">
                      Téléphone {setupRole === 'livreur' ? '(recommandé pour contacter les clients)' : '(optionnel)'}
                    </label>
                    <PhoneInput
                      id="setup-phone"
                      value={setupPhone}
                      onChange={setSetupPhone}
                      lang="fr"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="setup-password" className="text-xs font-semibold text-[#F7B733]">
                      Mot de passe
                    </label>
                    <input
                      id="setup-password"
                      required
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      placeholder="Minimum 6 caractères"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="setup-confirm-password" className="text-xs font-semibold text-[#F7B733]">
                      Confirmer le mot de passe
                    </label>
                    <input
                      id="setup-confirm-password"
                      required
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      value={setupConfirmPassword}
                      onChange={(e) => setSetupConfirmPassword(e.target.value)}
                      placeholder="Retapez le mot de passe"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
                    />
                  </div>

                  {setupError && (
                    <div role="alert" className="bg-[#331819] border border-[#991B1B] text-[#FECACA] rounded-xl p-3 text-xs leading-relaxed">
                      {setupError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={setupBusy}
                    className="btn-gold w-full min-h-[48px] text-[11px] uppercase tracking-[0.18em] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {setupBusy ? 'Création…' : 'Créer le compte'}
                  </button>
                </form>

                <p className="text-xs text-center text-[#A89F92]">
                  Déjà un compte ?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setSetupError(null);
                      setLoginError(null);
                    }}
                    className="font-semibold text-[#F7B733] hover:underline cursor-pointer"
                  >
                    Se connecter
                  </button>
                </p>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  // Blocage strict si un membre connecté tente d'ouvrir l'URL d'un autre poste
  if (roleMismatch && lockedRole) {
    return (
      <div className="min-h-screen bg-[#0E0D0C] flex flex-col items-center justify-center p-6">
        <BrandThemeSync accentColor={accent} />
        <div className="bg-[#151412] border border-white/[0.1] max-w-md w-full p-8 text-center space-y-5 shadow-2xl shadow-black/50">
          <div className="w-12 h-12 bg-[#331819] border border-[#991B1B]/60 mx-auto flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#FCA5A5]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display font-medium text-2xl text-[#F4EFE6]">
              Accès réservé au poste {ROLE_LABELS[lockedRole]}
            </h1>
            <p className="text-sm text-[#ABA295] leading-relaxed">
              Vous êtes actuellement connecté en tant que <strong className="text-[#F4EFE6]">{user.fullName}</strong> ({ROLE_LABELS[user.role]}). Pour ouvrir l’interface {ROLE_LABELS[lockedRole]}, déconnectez-vous puis utilisez un compte {ROLE_LABELS[lockedRole]}.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href={ROLE_META[user.role].path}
              className="btn-gold flex-1 min-h-[44px] px-4 text-[11px] uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center"
            >
              Mon espace ({ROLE_LABELS[user.role]})
            </Link>
            <button
              type="button"
              onClick={clearSession}
              className="flex-1 min-h-[44px] px-4 border border-white/[0.16] text-[11px] uppercase tracking-[0.16em] font-medium text-[#F4EFE6] hover:border-white/40 transition-colors cursor-pointer"
            >
              Changer de compte
            </button>
          </div>
        </div>
      </div>
    );
  }

  const roleBadgeCounts: Record<StaffRole, number> = {
    serveur: orders.filter((o) => o.status === 'en_attente_serveur' || o.status === 'prete').length,
    cuisine: orders.filter((o) => o.status === 'validee_cuisine').length,
    caisse: orders.filter((o) => ['validee_cuisine', 'prete', 'servie'].includes(o.status)).length,
    livreur: orders.filter(
      (o) =>
        o.fulfillment === 'livraison' &&
        o.deliveryStatus !== 'livree' &&
        ['validee_cuisine', 'prete', 'servie'].includes(o.status)
    ).length,
    gerant: 0,
  };

  const roleLabelWithCount = (r: StaffRole) =>
    roleBadgeCounts[r] > 0 ? `${ROLE_LABELS[r]} (${roleBadgeCounts[r]})` : ROLE_LABELS[r];

  return (
    <div className="min-h-screen bg-[#0E0D0C] text-[#F4EFE6]">
      <BrandThemeSync accentColor={accent} />
      <ConnectionBanner
        sseConnected={sseConnected}
        dark={isKitchenDark}
        onRetry={() => {
          loadBootstrap();
          loadStaffData();
        }}
      />

      {/* En-tête personnel 3 zones */}
      <header className="no-print sticky top-0 z-30 border-b border-white/[0.08] bg-[#0E0D0C]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-6">
          <Link href="/" className="shrink-0">
            <BrandMark restaurant={restaurant} size="sm" inverted={isKitchenDark} />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[11px] uppercase tracking-[0.16em] font-medium">
            {user.role === 'gerant' && !lockedRole ? (
              ALL_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setActiveView(r)}
                  className={`py-1.5 border-b-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeView === r
                      ? 'text-[#F4EFE6] border-[#F59B0A] font-semibold'
                      : 'text-[#ABA295] border-transparent hover:text-[#F4EFE6]'
                  }`}
                >
                  {roleLabelWithCount(r)}
                </button>
              ))
            ) : user.role === 'gerant' && lockedRole ? (
              ALL_ROLES.map((r) => (
                <Link
                  key={r}
                  href={ROLE_META[r].path}
                  className={`py-1.5 border-b-2 whitespace-nowrap shrink-0 transition-colors ${
                    effectiveView === r
                      ? 'text-[#F4EFE6] border-[#F59B0A] font-semibold'
                      : 'text-[#ABA295] border-transparent hover:text-[#F4EFE6]'
                  }`}
                >
                  {roleLabelWithCount(r)}
                </Link>
              ))
            ) : (
              <span className="text-[#F59B0A]">
                Poste {ROLE_LABELS[user.role]}
              </span>
            )}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex flex-col items-end leading-tight mr-1">
              <span className="text-xs text-[#F4EFE6] font-medium">{user.fullName}</span>
              <span className="font-mono-tabular text-[10px] text-[#ABA295]">
                {user.matricule || user.username.toUpperCase()}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                loadBootstrap();
                loadStaffData();
              }}
              aria-label="Actualiser"
              className="h-10 w-10 border border-white/[0.12] hover:border-white/35 text-[#ABA295] hover:text-[#F4EFE6] flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={clearSession}
              className="h-10 px-3.5 text-[11px] uppercase tracking-[0.14em] font-medium inline-flex items-center gap-1.5 border border-white/[0.12] hover:border-white/35 text-[#F4EFE6] transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>

        {/* Sélecteur mobile pour le gérant uniquement */}
        {user.role === 'gerant' && (
          <div className="md:hidden px-4 pb-2.5 flex gap-2 overflow-x-auto border-t border-white/[0.06] pt-2">
            {ALL_ROLES.map((r) =>
              lockedRole ? (
                <Link
                  key={r}
                  href={ROLE_META[r].path}
                  className={`min-h-[36px] px-3.5 text-[11px] uppercase tracking-[0.12em] font-medium flex items-center whitespace-nowrap shrink-0 border transition-colors ${
                    effectiveView === r
                      ? 'btn-gold border-transparent font-semibold'
                      : 'border-white/[0.12] bg-[#151412] text-[#ABA295]'
                  }`}
                >
                  {roleLabelWithCount(r)}
                </Link>
              ) : (
                <button
                  key={r}
                  type="button"
                  onClick={() => setActiveView(r)}
                  className={`min-h-[36px] px-3.5 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                    activeView === r
                      ? 'btn-gold border-transparent font-semibold'
                      : 'border-white/[0.12] bg-[#151412] text-[#ABA295]'
                  }`}
                >
                  {roleLabelWithCount(r)}
                </button>
              )
            )}
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        {createdIdentifier && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#182920] border border-[#2F7D57]/60 text-[#D1FAE5] rounded-2xl px-4 py-3 flex items-center justify-between gap-4 text-sm"
          >
            <span>
              Compte créé. Votre numéro matricule unique est{' '}
              <strong className="font-mono-tabular tracking-wider text-white">
                {createdIdentifier}
              </strong>.
            </span>
            <button
              type="button"
              onClick={() => setCreatedIdentifier(null)}
              className="text-xs font-semibold text-[#86EFAC] hover:underline shrink-0 cursor-pointer"
            >
              Fermer
            </button>
          </motion.div>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={effectiveView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
          >
            {effectiveView === 'serveur' && (
              <WaiterView
                restaurant={restaurant}
                orders={orders}
                categories={bootstrap.categories}
                menuItems={bootstrap.menuItems}
                tables={bootstrap.tables}
                liveRefreshKey={staffRefreshKey}
                onRefresh={loadStaffData}
              />
            )}
            {effectiveView === 'cuisine' && (
              <KitchenView orders={orders} onRefresh={loadStaffData} />
            )}
            {effectiveView === 'caisse' && (
              <CashierView
                restaurant={restaurant}
                orders={orders}
                closings={closings}
                onRefresh={loadStaffData}
              />
            )}
            {effectiveView === 'livreur' && token && (
              <DriverView
                token={token}
                currentUser={user}
                restaurant={restaurant}
                orders={orders}
                onRefresh={loadStaffData}
                onNotify={() => {
                  // Géré localement dans DriverView
                }}
              />
            )}
            {effectiveView === 'gerant' && (
              <ManagerView
                restaurant={restaurant}
                orders={orders}
                closings={closings}
                categories={bootstrap.categories}
                menuItems={bootstrap.menuItems}
                tables={bootstrap.tables}
                liveRefreshKey={staffRefreshKey}
                onBootstrapRefresh={loadBootstrap}
                onOpenRole={lockedRole ? undefined : (role) => setActiveView(role)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
