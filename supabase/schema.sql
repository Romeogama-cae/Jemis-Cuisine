-- =============================================================================
-- Schéma PostgreSQL / Supabase — Système de gestion de restaurant QR (Kinshasa)
-- Réutilisable pour tout restaurant (multi-enseigne via restaurant_id)
-- Sans dépendance propriétaire, sans abonnement, sécurisé par RLS.
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Types énumérés
create type staff_role as enum ('serveur', 'cuisine', 'caisse', 'gerant');
create type currency_code as enum ('FC', 'USD');
create type fulfillment_type as enum ('sur_place', 'a_emporter');
create type payment_method as enum ('especes', 'mobile_money');
create type mobile_money_provider as enum ('mpesa', 'airtel_money', 'orange_money', 'afrimoney');
create type order_status as enum (
  'en_attente_serveur',
  'validee_cuisine',
  'prete',
  'servie',
  'payee',
  'refusee',
  'annulee'
);

-- 2. Configuration du restaurant (reconfigurable sans toucher au code)
create table restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text not null default '',
  address text not null default '',
  phone text not null default '',
  logo_url text,
  accent_color text not null default '#1B5E42',
  currency currency_code not null default 'FC',
  receipt_footer text not null default 'Merci de votre visite.',
  updated_at timestamptz not null default now()
);

-- 3. Profils du personnel (liés à auth.users Supabase)
create table staff_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  full_name text not null,
  email text not null,
  role staff_role not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Tables & codes QR
create table dining_tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  code text not null,
  label text not null,
  zone text not null default 'Salle',
  capacity integer not null default 4 check (capacity > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (restaurant_id, code)
);

-- 5. Catégories & Menu
create table menu_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  category_id uuid not null references menu_categories(id) on delete restrict,
  name text not null,
  description text not null default '',
  price_minor integer not null check (price_minor >= 0), -- FC entier ou cents USD
  image_url text,
  is_available boolean not null default true,
  prep_minutes integer not null default 15 check (prep_minutes > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Commandes (aucune suppression de commande payée autorisée)
create table orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  order_code text unique not null,
  tracking_token_hash text not null, -- SHA-256 du jeton client
  idempotency_key text unique not null,
  table_id uuid references dining_tables(id) on delete set null,
  table_code text,
  fulfillment fulfillment_type not null,
  customer_name text,
  customer_phone text,
  payment_method payment_method not null,
  status order_status not null default 'en_attente_serveur',
  total_minor integer not null check (total_minor >= 0), -- Calculé uniquement par le serveur
  currency currency_code not null,
  notes text not null default '',
  source text not null default 'client_qr' check (source in ('client_qr', 'serveur')),
  validated_by uuid references staff_profiles(id),
  validated_at timestamptz,
  ready_by uuid references staff_profiles(id),
  ready_at timestamptz,
  served_by uuid references staff_profiles(id),
  served_at timestamptz,
  paid_at timestamptz,
  receipt_number text unique,
  refusal_reason text,
  refused_by uuid references staff_profiles(id),
  created_at timestamptz not null default now()
);

-- 7. Lignes de commande (instantané des prix calculés serveur)
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  menu_item_id uuid references menu_items(id) on delete set null,
  item_name text not null,
  unit_price_minor integer not null check (unit_price_minor >= 0),
  quantity integer not null check (quantity > 0),
  line_total_minor integer not null check (line_total_minor >= 0),
  note text not null default ''
);

-- 8. Paiements (espèces ou mobile money vérifié manuellement)
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique not null references orders(id) on delete restrict,
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  method payment_method not null,
  amount_due_minor integer not null check (amount_due_minor >= 0),
  amount_tendered_minor integer,
  change_due_minor integer,
  mobile_provider mobile_money_provider,
  mobile_reference text,
  cashier_id uuid not null references staff_profiles(id),
  cashier_name text not null,
  created_at timestamptz not null default now(),
  constraint chk_mobile_ref_required check (
    method <> 'mobile_money' or (mobile_provider is not null and length(trim(coalesce(mobile_reference, ''))) >= 4)
  )
);

-- 9. Journal d'annulations (immuable)
create table order_cancellations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique not null references orders(id) on delete restrict,
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  previous_status order_status not null,
  reason text not null check (length(trim(reason)) >= 3),
  author_id uuid not null references staff_profiles(id),
  author_name text not null,
  author_role staff_role not null,
  amount_minor integer not null,
  created_at timestamptz not null default now()
);

-- 10. Clôtures de journée
create table daily_closings (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  business_date date not null,
  closed_by uuid not null references staff_profiles(id),
  closed_by_name text not null,
  orders_paid_count integer not null,
  orders_cancelled_count integer not null,
  cash_expected_minor integer not null,
  cash_declared_minor integer not null,
  cash_variance_minor integer not null,
  mobile_money_total_minor integer not null,
  total_net_minor integer not null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- Empêcher toute suppression d'une commande payée
create or replace function prevent_paid_order_delete()
returns trigger language plpgsql as $$
begin
  if old.status = 'payee' or old.paid_at is not null then
    raise exception 'Une commande payée ne peut jamais être supprimée. Utilisez une annulation avec motif.';
  end if;
  return old;
end;
$$;

create trigger trg_prevent_paid_order_delete
before delete on orders
for each row execute function prevent_paid_order_delete();

-- Fonction RPC serveur : création de commande QR avec calcul des prix et idempotence
create or replace function submit_qr_order(
  p_restaurant_id uuid,
  p_idempotency_key text,
  p_table_code text,
  p_fulfillment fulfillment_type,
  p_customer_name text,
  p_customer_phone text,
  p_payment_method payment_method,
  p_notes text,
  p_items jsonb,
  p_tracking_token_hash text
) returns orders language plpgsql security definer set search_path = public as $$
declare
  v_existing orders;
  v_order orders;
  v_rest restaurants;
  v_table_id uuid;
  v_total integer := 0;
  v_item jsonb;
  v_menu menu_items;
  v_qty integer;
  v_order_code text;
begin
  -- Idempotence : retourner la commande existante si déjà enregistrée
  select * into v_existing from orders where idempotency_key = p_idempotency_key;
  if found then
    return v_existing;
  end if;

  select * into v_rest from restaurants where id = p_restaurant_id;
  if not found then
    raise exception 'Restaurant introuvable';
  end if;

  if p_fulfillment = 'a_emporter' and (length(trim(coalesce(p_customer_name,''))) < 2 or length(trim(coalesce(p_customer_phone,''))) < 6) then
    raise exception 'Nom et téléphone obligatoires pour une commande à emporter';
  end if;

  if p_fulfillment = 'sur_place' then
    select id into v_table_id from dining_tables where restaurant_id = p_restaurant_id and code = p_table_code and is_active = true;
    if not found then
      raise exception 'Table invalide ou inactive';
    end if;
  end if;

  v_order_code := 'CMD-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into orders (
    restaurant_id, order_code, tracking_token_hash, idempotency_key,
    table_id, table_code, fulfillment, customer_name, customer_phone,
    payment_method, status, total_minor, currency, notes, source
  ) values (
    p_restaurant_id, v_order_code, p_tracking_token_hash, p_idempotency_key,
    v_table_id, p_table_code, p_fulfillment, nullif(trim(p_customer_name), ''), nullif(trim(p_customer_phone), ''),
    p_payment_method, 'en_attente_serveur', 0, v_rest.currency, left(coalesce(p_notes,''), 300), 'client_qr'
  ) returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(50, (v_item->>'quantity')::integer));
    select * into v_menu from menu_items
    where id = (v_item->>'menuItemId')::uuid
      and restaurant_id = p_restaurant_id
      and is_available = true;
    if not found then
      raise exception 'Article indisponible ou épuisé';
    end if;
    insert into order_items (order_id, menu_item_id, item_name, unit_price_minor, quantity, line_total_minor, note)
    values (v_order.id, v_menu.id, v_menu.name, v_menu.price_minor, v_qty, v_menu.price_minor * v_qty, left(coalesce(v_item->>'note',''), 160));
    v_total := v_total + (v_menu.price_minor * v_qty);
  end loop;

  if v_total <= 0 then
    raise exception 'La commande doit contenir au moins un article';
  end if;

  update orders set total_minor = v_total where id = v_order.id returning * into v_order;
  return v_order;
end;
$$;

-- Helper RLS pour lire le rôle du personnel connecté
create or replace function current_staff_role(p_restaurant_id uuid)
returns staff_role language sql stable security definer set search_path = public as $$
  select role from staff_profiles
  where id = auth.uid() and restaurant_id = p_restaurant_id and is_active = true
  limit 1;
$$;

-- Activation RLS sur toutes les tables
alter table restaurants enable row level security;
alter table staff_profiles enable row level security;
alter table dining_tables enable row level security;
alter table menu_categories enable row level security;
alter table menu_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table payments enable row level security;
alter table order_cancellations enable row level security;
alter table daily_closings enable row level security;

-- Lecture publique du catalogue & config (sans compte)
create policy "public_read_restaurant" on restaurants for select using (true);
create policy "public_read_categories" on menu_categories for select using (is_active = true);
create policy "public_read_menu" on menu_items for select using (true);
create policy "public_read_tables" on dining_tables for select using (is_active = true);

-- Gérant : configuration, menu, tables, personnel
create policy "gerant_manage_restaurant" on restaurants for all
  using (current_staff_role(id) = 'gerant') with check (current_staff_role(id) = 'gerant');
create policy "gerant_manage_categories" on menu_categories for all
  using (current_staff_role(restaurant_id) = 'gerant') with check (current_staff_role(restaurant_id) = 'gerant');
create policy "gerant_manage_menu" on menu_items for all
  using (current_staff_role(restaurant_id) = 'gerant') with check (current_staff_role(restaurant_id) = 'gerant');
create policy "gerant_manage_tables" on dining_tables for all
  using (current_staff_role(restaurant_id) = 'gerant') with check (current_staff_role(restaurant_id) = 'gerant');
create policy "staff_read_own_profile" on staff_profiles for select
  using (id = auth.uid() or current_staff_role(restaurant_id) = 'gerant');
create policy "gerant_manage_staff" on staff_profiles for all
  using (current_staff_role(restaurant_id) = 'gerant') with check (current_staff_role(restaurant_id) = 'gerant');

-- Commandes : isolation stricte par rôle (la cuisine ne voit jamais en_attente_serveur)
create policy "serveur_caisse_gerant_read_orders" on orders for select
  using (current_staff_role(restaurant_id) in ('serveur', 'caisse', 'gerant'));
create policy "cuisine_read_validated_orders" on orders for select
  using (current_staff_role(restaurant_id) = 'cuisine' and status in ('validee_cuisine', 'prete'));
create policy "serveur_gerant_update_orders" on orders for update
  using (current_staff_role(restaurant_id) in ('serveur', 'gerant'));
create policy "cuisine_mark_ready" on orders for update
  using (current_staff_role(restaurant_id) = 'cuisine' and status = 'validee_cuisine')
  with check (status = 'prete');
create policy "caisse_gerant_read_payments" on payments for select
  using (current_staff_role(restaurant_id) in ('caisse', 'gerant'));
create policy "caisse_gerant_insert_payments" on payments for insert
  with check (current_staff_role(restaurant_id) in ('caisse', 'gerant'));
create policy "caisse_gerant_read_cancellations" on order_cancellations for select
  using (current_staff_role(restaurant_id) in ('caisse', 'gerant'));
create policy "caisse_gerant_insert_cancellations" on order_cancellations for insert
  with check (current_staff_role(restaurant_id) in ('caisse', 'gerant'));
create policy "caisse_gerant_closings" on daily_closings for all
  using (current_staff_role(restaurant_id) in ('caisse', 'gerant'))
  with check (current_staff_role(restaurant_id) in ('caisse', 'gerant'));

-- Publication temps réel Supabase
alter publication supabase_realtime add table orders;
alter publication supabase_realtime add table menu_items;
