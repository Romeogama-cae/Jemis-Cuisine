'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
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
    username: string;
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
              payload.type === 'reservations_updated'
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
        setPendingRegistration({
          username: json.user.username,
          fullName: json.user.fullName,
          role: json.user.role,
        });
        setLoginUsername(json.user.username);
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
      setCreatedIdentifier(json.user.username);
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
      <div className="min-h-screen bg-[#121110] flex items-center justify-center p-6 text-sm text-[#A89F92]">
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
      <div className="min-h-screen bg-[#121110] flex flex-col">
        <BrandThemeSync accentColor={accent} />
        <header className="h-16 px-4 sm:px-6 border-b border-[#F7B733]/14 bg-[#121110] flex items-center justify-between gap-6">
          <Link href="/" className="shrink-0">
            <BrandMark restaurant={restaurant} size="sm" />
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/" className="text-[#A89F92] hover:text-[#F7B733] whitespace-nowrap">
              Site public
            </Link>
            <Link href="/client" className="text-[#A89F92] hover:text-[#F7B733] whitespace-nowrap">
              Commander
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-[#1A1917] border border-[#F7B733]/14 rounded-2xl max-w-md w-full p-6 sm:p-8 space-y-6">
            {authMode === 'login' ? (
              <>
                <div className="grid grid-cols-4 gap-1 p-1 bg-[#121110] rounded-xl border border-[#F7B733]/12">
                  {ALL_ROLES.map((r) => {
                    const active = targetRole === r;
                    if (lockedRole) {
                      return (
                        <Link
                          key={r}
                          href={ROLE_META[r].path}
                          className={`min-h-[38px] rounded-lg text-xs font-medium flex items-center justify-center whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-[#2A2723] text-[#F7B733] font-semibold'
                              : 'text-[#A89F92] hover:text-[#F8F1E4]'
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
                        className={`min-h-[38px] rounded-lg text-xs font-medium flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2A2723] text-[#F7B733] font-semibold'
                            : 'text-[#A89F92] hover:text-[#F8F1E4]'
                        }`}
                      >
                        {ROLE_LABELS[r]}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs text-[#A89F92]">
                    <RoleIcon className="w-4 h-4" />
                    <span className="font-mono-tabular">{ROLE_META[targetRole].path}</span>
                  </div>
                  <h1 className="font-display font-semibold text-2xl text-[#F7B733]">
                    Se connecter
                  </h1>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="login-user" className="text-xs font-semibold text-[#F7B733]">
                      Identifiant
                    </label>
                    <input
                      id="login-user"
                      required
                      type="text"
                      autoComplete="username"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="Ex. ger-001"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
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
                    className="w-full min-h-[48px] rounded-full text-[#121110] text-sm font-semibold cursor-pointer disabled:opacity-60"
                    style={{ backgroundColor: accent }}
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
                  <div className="text-xs text-[#A89F92]">Votre identifiant de connexion</div>
                  <div className="font-mono-tabular text-xl font-bold text-[#F7B733]">
                    {pendingRegistration.username}
                  </div>
                </div>

                <p className="text-xs text-[#FCD34D] leading-relaxed">
                  Une fois approuvé par le gérant, vous pourrez vous connecter avec cet identifiant et votre mot de passe.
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
                    <input
                      id="setup-phone"
                      type="tel"
                      autoComplete="tel"
                      value={setupPhone}
                      onChange={(e) => setSetupPhone(e.target.value)}
                      placeholder="Ex. +243 81 000 0000"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F7B733]/18 bg-[#121110] text-[#EFEAE2] text-sm"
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
                    className="w-full min-h-[48px] rounded-full text-[#121110] text-sm font-semibold cursor-pointer disabled:opacity-60"
                    style={{ backgroundColor: accent }}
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
      <div className="min-h-screen bg-[#121110] flex flex-col items-center justify-center p-6">
        <BrandThemeSync accentColor={accent} />
        <div className="bg-[#1A1917] border border-[#F7B733]/18 rounded-2xl max-w-md w-full p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#331819] border border-[#991B1B]/60 mx-auto flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#FCA5A5]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display font-semibold text-2xl text-[#F7B733]">
              Accès réservé au poste {ROLE_LABELS[lockedRole]}
            </h1>
            <p className="text-sm text-[#A89F92] leading-relaxed">
              Vous êtes actuellement connecté en tant que <strong className="text-[#F8F1E4]">{user.fullName}</strong> ({ROLE_LABELS[user.role]}). Pour ouvrir l’interface {ROLE_LABELS[lockedRole]}, déconnectez-vous puis utilisez un compte {ROLE_LABELS[lockedRole]}.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href={ROLE_META[user.role].path}
              className="flex-1 min-h-[44px] px-4 rounded-full text-[#121110] text-sm font-semibold inline-flex items-center justify-center"
              style={{ backgroundColor: accent }}
            >
              Mon espace ({ROLE_LABELS[user.role]})
            </Link>
            <button
              type="button"
              onClick={clearSession}
              className="flex-1 min-h-[44px] px-4 rounded-full border border-[#F7B733]/25 text-sm font-medium text-[#EFEAE2] hover:bg-white/5 cursor-pointer"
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
    <div
      className={`min-h-screen transition-colors ${
        isKitchenDark ? 'bg-[#121110] text-[#EFEAE2]' : 'bg-[#121110] text-[#F7B733]'
      }`}
    >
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
      <header
        className={`no-print sticky top-0 z-30 border-b backdrop-blur-md ${
          isKitchenDark
            ? 'bg-[#121110]/92 border-[#F7B733]/14'
            : 'bg-[#121110]/92 border-[#F7B733]/14'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <Link href="/" className="shrink-0">
            <BrandMark restaurant={restaurant} size="sm" inverted={isKitchenDark} />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {user.role === 'gerant' && !lockedRole ? (
              ALL_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setActiveView(r)}
                  className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeView === r
                      ? 'text-[#F7B733] underline underline-offset-8'
                      : 'text-[#A89F92] hover:text-[#F7B733]'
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
                  className={`whitespace-nowrap shrink-0 transition-colors ${
                    effectiveView === r
                      ? 'text-[#F7B733] underline underline-offset-8'
                      : 'text-[#A89F92] hover:text-[#F7B733]'
                  }`}
                >
                  {roleLabelWithCount(r)}
                </Link>
              ))
            ) : (
              <span className="text-[#F7B733]">
                Poste {ROLE_LABELS[user.role]}
              </span>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span className={`hidden sm:inline text-xs ${isKitchenDark ? 'text-[#A8A29E]' : 'text-[#A89F92]'}`}>
              {user.fullName}
            </span>
            <button
              type="button"
              onClick={() => {
                loadBootstrap();
                loadStaffData();
              }}
              aria-label="Actualiser"
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center border cursor-pointer ${
                isKitchenDark
                  ? 'border-white/15 hover:bg-white/10 text-white'
                  : 'border-[#F7B733]/14 hover:bg-[#22201D] text-[#F7B733]'
              }`}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={clearSession}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer whitespace-nowrap ${
                isKitchenDark
                  ? 'border-white/15 hover:bg-white/10 text-white'
                  : 'border-[#F7B733]/14 hover:bg-[#22201D] text-[#F7B733]'
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              Déconnexion
            </button>
          </div>
        </div>

        {/* Sélecteur mobile pour le gérant uniquement */}
        {user.role === 'gerant' && (
          <div className="md:hidden px-4 pb-2.5 flex gap-2 overflow-x-auto">
            {ALL_ROLES.map((r) =>
              lockedRole ? (
                <Link
                  key={r}
                  href={ROLE_META[r].path}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold flex items-center whitespace-nowrap shrink-0 border ${
                    effectiveView === r
                      ? 'text-[#121110] border-transparent'
                      : 'border-[#F7B733]/14 bg-[#1A1917] text-[#EFEAE2]'
                  }`}
                  style={effectiveView === r ? { backgroundColor: accent } : undefined}
                >
                  {roleLabelWithCount(r)}
                </Link>
              ) : (
                <button
                  key={r}
                  type="button"
                  onClick={() => setActiveView(r)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
                    activeView === r
                      ? 'text-[#121110] border-transparent'
                      : 'border-[#F7B733]/14 bg-[#1A1917] text-[#EFEAE2]'
                  }`}
                  style={activeView === r ? { backgroundColor: accent } : undefined}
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
          <div className="bg-[#182920] border border-[#2F7D57]/60 text-[#D1FAE5] rounded-2xl px-4 py-3 flex items-center justify-between gap-4 text-sm">
            <span>
              Compte créé. Votre identifiant de connexion est{' '}
              <strong className="font-mono-tabular text-white">{createdIdentifier}</strong>.
            </span>
            <button
              type="button"
              onClick={() => setCreatedIdentifier(null)}
              className="text-xs font-semibold text-[#86EFAC] hover:underline shrink-0 cursor-pointer"
            >
              Fermer
            </button>
          </div>
        )}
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
            liveRefreshKey={staffRefreshKey}
            onOpenRole={lockedRole ? undefined : (role) => setActiveView(role)}
          />
        )}
      </main>
    </div>
  );
}
