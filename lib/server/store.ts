import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  CancellationRecord,
  CardBrand,
  CurrencyCode,
  CustomerInquiry,
  CustomerReview,
  DailyClosing,
  DiningTable,
  ExperiencePost,
  FulfillmentType,
  InquiryStatus,
  InquiryType,
  ManagerReport,
  MenuCategory,
  MenuItem,
  MobileMoneyProvider,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PublicCustomerReview,
  PublicCustomerUser,
  PublicStaffUser,
  ReservationPaymentChoice,
  ReservationRequest,
  ReservationStatus,
  ReservationVoucherType,
  RestaurantConfig,
  StaffRole,
} from '@/lib/types';
import { publishEvent } from '@/lib/server/realtime';
import {
  collectAllIdentifiers,
  generateCustomerCode,
  generateInquiryCode,
  generateOrderCode,
  generateReceiptNumber,
  generateReservationCode,
  generateStaffMatricule,
  generateVoucherCode,
} from '@/lib/server/identifiers';

export interface StoredStaffUser extends PublicStaffUser {
  passwordHash: string;
  passwordSalt: string;
}

export interface StoredCustomerUser extends PublicCustomerUser {
  passwordHash: string;
  passwordSalt: string;
}

export interface StoredOrder extends Order {
  trackingTokenHash: string;
}

export interface StoreState {
  restaurant: RestaurantConfig;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  staffUsers: StoredStaffUser[];
  customerUsers?: StoredCustomerUser[];
  orders: StoredOrder[];
  cancellations: CancellationRecord[];
  closings: DailyClosing[];
  reservations?: ReservationRequest[];
  inquiries?: CustomerInquiry[];
  reviews?: CustomerReview[];
  experiences?: ExperiencePost[];
  receiptSeq: number;
  orderSeq: number;
  reservationSeq?: number;
  inquirySeq?: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.resolve(DATA_DIR, 'restaurant-store.json');

const globalForStore = globalThis as unknown as {
  __restaurantStore?: StoreState;
};

export function hashTrackingToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function makeOrderItem(
  menuItem: MenuItem,
  quantity: number,
  note = ''
): OrderItem {
  return {
    id: crypto.randomUUID(),
    menuItemId: menuItem.id,
    name: menuItem.name,
    unitPriceMinor: menuItem.priceMinor,
    quantity,
    lineTotalMinor: menuItem.priceMinor * quantity,
    note,
  };
}

function createJemisCatalog(): {
  restaurant: RestaurantConfig;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  experiences: ExperiencePost[];
} {
  const nowIso = new Date().toISOString();

  const categories: MenuCategory[] = [
    { id: 'cat-teppanyaki', name: 'Teppanyaki', sortOrder: 1, isActive: true },
    { id: 'cat-entrees', name: 'Entrées', sortOrder: 2, isActive: true },
    { id: 'cat-sushi', name: 'Sushi', sortOrder: 3, isActive: true },
    { id: 'cat-japonais', name: 'Plats japonais et asiatiques', sortOrder: 4, isActive: true },
    { id: 'cat-principaux', name: 'Plats principaux', sortOrder: 5, isActive: true },
    { id: 'cat-vegetariens', name: 'Plats végétariens', sortOrder: 6, isActive: true },
    { id: 'cat-boissons', name: 'Boissons', sortOrder: 7, isActive: true },
    { id: 'cat-cocktails', name: 'Cocktails', sortOrder: 8, isActive: true },
    { id: 'cat-desserts', name: 'Desserts', sortOrder: 9, isActive: true },
  ];

  // Seuls les prix figurant sur les cartes officielles transmises sont renseignés.
  // Les plats sans tarif confirmé restent à priceMinor = 0 (« Prix à confirmer »).
  const menuItems: MenuItem[] = [
    {
      id: 'item-teppan-menu-complet',
      categoryId: 'cat-teppanyaki',
      name: 'Menu Teppanyaki complet (par personne)',
      description:
        'Soupe Miso, apéritif au choix (Maki Roll spécialité du chef 3 pcs, Edamame ou Gyoza poulet/végétarien), plat principal (Poulet Teriyaki & Crevettes Jumbo avec nouilles aux œufs et légumes sautés) et choix de glaces. 3 services : 13h00–14h30, 19h00–20h30, 21h30–23h00.',
      priceMinor: 8000,
      imageUrl: '/assets/aistudio/1798454160802_9d925d86.jpg',
      isAvailable: true,
      prepMinutes: 25,
      sortOrder: 1,
    },
    {
      id: 'item-t08-teppan-principaux',
      categoryId: 'cat-teppanyaki',
      name: 'T08 · Plats principaux Teppanyaki (au choix)',
      description:
        'Préparés frais par le Chef sur le teppan selon vos préférences : Homard, Crevettes, Saumon, Poulet, Côtelettes d’agneau ou Tofu.',
      priceMinor: 3200,
      imageUrl: '/assets/aistudio/1798454160802_9d925d86.jpg',
      isAvailable: true,
      prepMinutes: 20,
      sortOrder: 2,
    },
    {
      id: 'item-t09-riz-hibachi',
      categoryId: 'cat-teppanyaki',
      name: 'T09 · Riz Hibachi',
      description:
        'Riz sauté préparé sur plaque chauffante avec œuf, légumes et assaisonnement japonais léger, sublimé par un arôme fumé et une saveur riche.',
      priceMinor: 2500,
      imageUrl: null,
      isAvailable: true,
      prepMinutes: 15,
      sortOrder: 3,
    },
    {
      id: 'item-t10-udon-teppan',
      categoryId: 'cat-teppanyaki',
      name: 'T10 · Nouilles Udon sautées sur teppan',
      description:
        'Épaisses nouilles japonaises udon sautées sur teppan avec légumes et sauce savoureuse, offrant une saveur fumée et riche en umami.',
      priceMinor: 2500,
      imageUrl: null,
      isAvailable: true,
      prepMinutes: 15,
      sortOrder: 4,
    },
    {
      id: 'item-dimsum-vapeur',
      categoryId: 'cat-entrees',
      name: 'Dim sums vapeur en panier bambou',
      description:
        'Bouchées vapeur maison servies chaudes avec trio de sauces pimentées et herbes fraîches.',
      priceMinor: 1600,
      imageUrl: '/assets/aistudio/1798454235424_96fe88be.jpg',
      isAvailable: true,
      prepMinutes: 14,
      sortOrder: 1,
    },
    {
      id: 'item-bao-maison',
      categoryId: 'cat-entrees',
      name: 'Bao artisanal de la maison',
      description:
        'Brioche vapeur moelleuse présentée sur assiette vert émeraude dorée.',
      priceMinor: 1400,
      imageUrl: '/assets/aistudio/1798454186557_a1c6edf6.jpg',
      isAvailable: true,
      prepMinutes: 12,
      sortOrder: 2,
    },
    {
      id: 'item-poulpe-grille',
      categoryId: 'cat-entrees',
      name: 'Tentacule de poulpe grillé & salade',
      description:
        'Poulpe saisi sur le gril, servi sur lit de salade croquante et radis finement tranchés.',
      priceMinor: 2400,
      imageUrl: '/assets/aistudio/1798454170696_1c386217.jpg',
      isAvailable: true,
      prepMinutes: 16,
      sortOrder: 3,
    },
    {
      id: 'item-sushi-plateau',
      categoryId: 'cat-sushi',
      name: 'Grand plateau Sushi & Sashimi',
      description:
        'Assortiment sur glace de sashimi de saumon et thon, nigiri crevette et makis signature décorés de fleurs comestibles.',
      priceMinor: 5500,
      imageUrl: '/assets/aistudio/1798454151831_b8d84703.jpg',
      isAvailable: true,
      prepMinutes: 20,
      sortOrder: 1,
    },
    {
      id: 'item-sushi-baquet',
      categoryId: 'cat-sushi',
      name: 'Assortiment Maki & Sashimi en baquet japonais',
      description:
        'Sélection de rolls croustillants, nigiri et sashimi présentés sous dôme sur glace pilée.',
      priceMinor: 4200,
      imageUrl: '/assets/aistudio/1798454136438_2c70bd83.jpg',
      isAvailable: true,
      prepMinutes: 20,
      sortOrder: 2,
    },
    {
      id: 'item-bento-saumon',
      categoryId: 'cat-japonais',
      name: 'Bento japonais saumon & accompagnements',
      description:
        'Coffret laqué comprenant nigiri et makis au saumon, brocolis sautés, gingembre mariné et wasabi.',
      priceMinor: 2800,
      imageUrl: '/assets/aistudio/1798454175128_4b26a2e8.jpg',
      isAvailable: true,
      prepMinutes: 18,
      sortOrder: 1,
    },
    {
      id: 'item-dimsum-plat-epice',
      categoryId: 'cat-japonais',
      name: 'Duo Dim sums & plat sauté épicé',
      description:
        'Assortiment de dim sums vapeur accompagné d’un plat mijoté relevé aux poivrons et cébette.',
      priceMinor: 2600,
      imageUrl: '/assets/aistudio/1798454215074_f2d1d243.jpg',
      isAvailable: true,
      prepMinutes: 18,
      sortOrder: 2,
    },
    {
      id: 'item-poulet-grille',
      categoryId: 'cat-principaux',
      name: 'Poulet grillé mariné sur bambou',
      description:
        'Demi-poulet mariné aux épices maison, grillé et servi sur natte de bambou avec citron grillé.',
      priceMinor: 2200,
      imageUrl: '/assets/aistudio/1798454147155_9341ae28.jpg',
      isAvailable: true,
      prepMinutes: 22,
      sortOrder: 1,
    },
    {
      id: 'item-veggie-tofu',
      categoryId: 'cat-vegetariens',
      name: 'Assiette végétarienne Tofu & légumes sautés',
      description:
        'Options végétariennes au tofu, edamame, gyozas aux légumes et légumes sautés.',
      priceMinor: 1800,
      imageUrl: '/assets/aistudio/1798454183695_c312f099.jpg',
      isAvailable: true,
      prepMinutes: 15,
      sortOrder: 1,
    },
    {
      id: 'item-boisson-maison',
      categoryId: 'cat-boissons',
      name: 'Boissons fraîches & thés glacés',
      description: 'Sélection de boissons sans alcool, eaux et infusions fraîches de la maison.',
      priceMinor: 600,
      imageUrl: null,
      isAvailable: true,
      prepMinutes: 4,
      sortOrder: 1,
    },
    {
      id: 'item-cocktail-merry-mess',
      categoryId: 'cat-cocktails',
      name: 'Merry Mess (Collection Signature Noël)',
      description:
        'La richesse du cognac rencontre la douceur des pommes rouges caramélisées, relevée par une touche de citron jaune et la fraîcheur d’un jus d’ananas clarifié.',
      priceMinor: 2500,
      imageUrl: '/assets/aistudio/1798454194602_a19b5f07.jpg',
      isAvailable: true,
      prepMinutes: 6,
      sortOrder: 1,
    },
    {
      id: 'item-cocktail-snowy-mood',
      categoryId: 'cat-cocktails',
      name: 'Snowy Mood (Collection Signature Noël)',
      description:
        'L’acidité délicate de la cranberry s’allie à l’onctuosité de la crème de coco et du lait concentré, sublimée par notre sirop de cerise maison et une fine pluie de poudre de coco.',
      priceMinor: 2500,
      imageUrl: '/assets/aistudio/1798454179403_6db9428e.jpg',
      isAvailable: true,
      prepMinutes: 6,
      sortOrder: 2,
    },
    {
      id: 'item-cocktail-jingle-trouble',
      categoryId: 'cat-cocktails',
      name: 'Jingle Trouble (Collection Signature Noël)',
      description:
        'Une infusion de cerises rouges apporte une touche fruitée et mystérieuse au champagne. Des bulles élégantes et une robe festive.',
      priceMinor: 2500,
      imageUrl: '/assets/aistudio/1798454222603_ea9e6644.jpg',
      isAvailable: true,
      prepMinutes: 6,
      sortOrder: 3,
    },
    {
      id: 'item-t11-banane-flambee',
      categoryId: 'cat-desserts',
      name: 'T11 · Banane flambée',
      description: 'Dessert Teppanyaki flambé devant vous par le Chef.',
      priceMinor: 1500,
      imageUrl: '/assets/aistudio/1798454166074_5a26e8d8.jpg',
      isAvailable: true,
      prepMinutes: 10,
      sortOrder: 1,
    },
    {
      id: 'item-t12-glace-tempura',
      categoryId: 'cat-desserts',
      name: 'T12 · Glace tempura',
      description: 'Glace enrobée d’une fine pâte croustillante, servie minute.',
      priceMinor: 1500,
      imageUrl: null,
      isAvailable: true,
      prepMinutes: 10,
      sortOrder: 2,
    },
    {
      id: 'item-t13-fruits-saison',
      categoryId: 'cat-desserts',
      name: 'T13 · Assortiment de fruits de saison',
      description: 'Sélection fraîche de fruits de saison dressée minute.',
      priceMinor: 2000,
      imageUrl: null,
      isAvailable: true,
      prepMinutes: 8,
      sortOrder: 3,
    },
  ];

  const tables: DiningTable[] = [
    { id: 'tbl-1', code: 'T01', label: 'Table 01', zone: 'Salle principale', capacity: 4, isActive: true },
    { id: 'tbl-2', code: 'T02', label: 'Table 02', zone: 'Salle principale', capacity: 4, isActive: true },
    { id: 'tbl-3', code: 'T03', label: 'Table 03', zone: 'Espace lounge', capacity: 2, isActive: true },
    { id: 'tbl-4', code: 'T04', label: 'Table 04', zone: 'Espace lounge', capacity: 6, isActive: true },
    { id: 'tbl-5', code: 'T05', label: 'Table 05', zone: 'Table de groupe', capacity: 8, isActive: true },
  ];

  const restaurant: RestaurantConfig = {
    name: "Jemi's Cuisine",
    tagline: 'Expérience culinaire asiatique & fusion · Restaurant-Lounge',
    address: 'Galerie La Fontaine, 1er étage, avenue des Batetela, commune de la Gombe, Kinshasa, RDC',
    phone: '+243 999 909 365',
    secondaryPhone: '+243 991 622 222',
    email: 'jemiscuisine@gmail.com',
    instagramHandle: '@jemis_cuisine',
    instagramUrl: 'https://www.instagram.com/jemis_cuisine/',
    facebookUrl: 'https://www.facebook.com/profile.php?id=61559804910870',
    whatsappNumber: '243999909365',
    hours: [
      { label: 'Lundi', value: '13h00 – 23h55' },
      { label: 'Mardi', value: '13h00 – 23h55' },
      { label: 'Mercredi', value: '13h00 – 23h55' },
      { label: 'Jeudi', value: '13h00 – 23h55' },
      { label: 'Vendredi', value: '13h00 – 00h30' },
      { label: 'Samedi', value: '13h00 – 00h55' },
      { label: 'Dimanche', value: '13h00 – 00h30' },
    ],
    googleRatingLabel: 'Environ 4,6/5 sur 140 avis Google recensés',
    logoUrl: '/images/jemis_logo_transparent.png',
    accentColor: '#F59B0A',
    currency: 'USD',
    usdRateFc: 2850,
    receiptFooter: "Merci de votre visite chez Jemi's Cuisine · Galerie La Fontaine, Gombe.",
    updatedAt: nowIso,
  };

  return {
    restaurant,
    categories,
    menuItems,
    tables,
    experiences: createDefaultExperiences(),
  };
}

function createInitialSeedState(): StoreState {
  const catalog = createJemisCatalog();
  return {
    restaurant: catalog.restaurant,
    categories: catalog.categories,
    menuItems: catalog.menuItems,
    tables: catalog.tables,
    staffUsers: [], // Aucun mot de passe codé en dur : configuration Gérant au premier lancement
    customerUsers: [],
    orders: [], // Aucune vente fictive : seules les transactions réelles sont enregistrées
    cancellations: [],
    closings: [],
    reservations: [],
    inquiries: [],
    reviews: [],
    experiences: catalog.experiences,
    receiptSeq: 0,
    orderSeq: 1000,
    reservationSeq: 1000,
    inquirySeq: 1000,
  };
}

function createDefaultExperiences(): ExperiencePost[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'exp-teppanyaki-show',
      category: 'Teppanyaki Live',
      title: 'Menu Teppanyaki — 80 $ / personne',
      summary:
        'Un spectacle culinaire en direct sur plaque chauffante : Soupe Miso, apéritif au choix, Poulet Teriyaki & Crevettes Jumbo, choix de glaces.',
      body:
        "Vivez l'expérience Teppanyaki préparée devant vous par notre Chef au 1er étage de la Galerie La Fontaine. Trois services quotidiens : Premier service (13h00 à 14h30), Deuxième service (19h00 à 20h30) et Troisième service (21h30 à 23h00). Il est recommandé de réserver à l'avance.",
      imageUrl: '/assets/aistudio/1798454160802_9d925d86.jpg',
      scheduleLabel: '3 services · 13h · 19h · 21h30',
      createdAt: nowIso,
    },
    {
      id: 'exp-cocktails-noel',
      category: 'Cocktails Signature',
      title: 'Collection de Cocktails Signature de Noël',
      summary:
        'Découvrez Merry Mess, Snowy Mood et Jingle Trouble — trois créations festives proposées à 25 $ au bar lounge.',
      body:
        "Merry Mess (cognac, pommes rouges caramélisées, citron jaune, ananas clarifié) · Snowy Mood (cranberry, crème de coco, lait concentré, sirop de cerise maison) · Jingle Trouble (infusion de cerises rouges et champagne). À déguster dans l'ambiance lounge de Jemi's Cuisine.",
      imageUrl: '/assets/aistudio/1798454194602_a19b5f07.jpg',
      scheduleLabel: '25 $ · Édition festive',
      createdAt: nowIso,
    },
    {
      id: 'exp-sushi-lounge',
      category: 'Cuisine japonaise',
      title: 'Plateaux Sushi, Sashimi & Dim Sums',
      summary:
        'Grandes compositions de sushis sur glace, bentos japonais, dim sums vapeur en panier bambou et créations fusion.',
      body:
        "Dans notre salle aux arches illuminées et banquettes vert émeraude à la Gombe, partagez nos plateaux sushi, sashimis, dim sums et spécialités grillées. Les tarifs individuels non affichés sur les cartes transmises restent administrables directement par la direction.",
      imageUrl: '/assets/aistudio/1798454151831_b8d84703.jpg',
      scheduleLabel: 'Service dès 13h00',
      createdAt: nowIso,
    },
  ];
}

function loadStoreFromDisk(): StoreState {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && parsed.restaurant && Array.isArray(parsed.orders)) {
        if (parsed.restaurant.name === 'Bistro Gombe') {
          const catalog = createJemisCatalog();
          const migrated: StoreState = {
            ...catalog,
            staffUsers: Array.isArray(parsed.staffUsers) ? parsed.staffUsers : [],
            orders: [],
            cancellations: [],
            closings: [],
            reservations: Array.isArray(parsed.reservations) ? parsed.reservations : [],
            inquiries: [],
            receiptSeq: 0,
            orderSeq: 1000,
            reservationSeq: parsed.reservationSeq ?? 1000,
            inquirySeq: 1000,
          };
          persistStore(migrated);
          return migrated;
        }
        if (!parsed.categories?.some((c) => c.id === 'cat-teppanyaki')) {
          const catalog = createJemisCatalog();
          const upgraded: StoreState = {
            ...parsed,
            restaurant: {
              ...parsed.restaurant,
              logoUrl: parsed.restaurant.logoUrl || catalog.restaurant.logoUrl,
            },
            categories: catalog.categories,
            menuItems: catalog.menuItems,
            experiences: catalog.experiences,
          };
          persistStore(upgraded);
          return upgraded;
        }
        let dirty = false;
        if (
          !parsed.restaurant.logoUrl ||
          parsed.restaurant.logoUrl ===
            '/assets/aistudio/file_000000002e6c920ea01b792183dc625b_275090a8.png'
        ) {
          parsed.restaurant.logoUrl = '/images/jemis_logo_transparent.png';
          dirty = true;
        }
        if (!parsed.restaurant.facebookUrl) {
          parsed.restaurant.facebookUrl = 'https://www.facebook.com/profile.php?id=61559804910870';
          dirty = true;
        }
        if (
          !parsed.restaurant.accentColor ||
          ['#C9A754', '#C9B573', '#E38C3B'].includes(
            parsed.restaurant.accentColor.toUpperCase()
          )
        ) {
          parsed.restaurant.accentColor = '#F59B0A';
          dirty = true;
        }
        const defaultPrices: Record<string, number> = {
          'item-dimsum-vapeur': 1600,
          'item-bao-maison': 1400,
          'item-poulpe-grille': 2400,
          'item-sushi-plateau': 5500,
          'item-sushi-baquet': 4200,
          'item-bento-saumon': 2800,
          'item-dimsum-plat-epice': 2600,
          'item-poulet-grille': 2200,
          'item-veggie-tofu': 1800,
          'item-boisson-maison': 600,
        };
        const blueMenuFlyers = new Set([
          '/assets/aistudio/1798454116657_95da8543.jpg',
          '/assets/aistudio/1798447721310_ce816537.jpg',
          '/assets/aistudio/1798447724699_e7713a1c.jpg',
        ]);
        if (Array.isArray(parsed.menuItems)) {
          for (const item of parsed.menuItems) {
            if (item.priceMinor <= 0 && defaultPrices[item.id]) {
              item.priceMinor = defaultPrices[item.id];
              dirty = true;
            }
            if (item.imageUrl === '/assets/aistudio/1798454061685_53c96340.jpg') {
              item.imageUrl = '/assets/aistudio/1798454160802_9d925d86.jpg';
              dirty = true;
            } else if (item.imageUrl && blueMenuFlyers.has(item.imageUrl)) {
              item.imageUrl = null;
              dirty = true;
            }
            if (item.description && item.description.includes('Tarif à confirmer par la direction.')) {
              item.description = item.description
                .replace(/\s*Tarif à confirmer par la direction\./g, '')
                .trim();
              dirty = true;
            }
          }
        }
        if (Array.isArray(parsed.experiences)) {
          for (const exp of parsed.experiences) {
            if (exp.imageUrl === '/assets/aistudio/1798454061685_53c96340.jpg' || blueMenuFlyers.has(exp.imageUrl)) {
              exp.imageUrl = '/assets/aistudio/1798454160802_9d925d86.jpg';
              dirty = true;
            }
          }
        }
        if (!Array.isArray(parsed.reviews)) {
          parsed.reviews = [];
          dirty = true;
        }
        // Rétro-remplissage unique des matricules employés et codes clients existants
        const usedIds = collectAllIdentifiers(parsed);
        if (Array.isArray(parsed.staffUsers)) {
          for (const staff of parsed.staffUsers) {
            if (!staff.matricule || staff.matricule.trim().length < 5) {
              staff.matricule = generateStaffMatricule(staff.role, usedIds);
              dirty = true;
            }
          }
        }
        if (Array.isArray(parsed.customerUsers)) {
          for (const cus of parsed.customerUsers) {
            if (!cus.customerCode || cus.customerCode.trim().length < 5) {
              cus.customerCode = generateCustomerCode(usedIds);
              dirty = true;
            }
          }
        }
        if (dirty) {
          persistStore(parsed);
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error('[store] Impossible de lire le fichier de données, réinitialisation.', err);
  }
  const initial = createInitialSeedState();
  persistStore(initial);
  return initial;
}

export function getStore(): StoreState {
  if (!globalForStore.__restaurantStore) {
    globalForStore.__restaurantStore = loadStoreFromDisk();
  }
  return globalForStore.__restaurantStore;
}

export function persistStore(state: StoreState = getStore()): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = path.resolve(DATA_DIR, `store.${process.pid}.${Date.now()}.tmp`);
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_FILE);
  } catch (err) {
    console.error('[store] Erreur d’écriture disque.', err);
  }
}

export function sanitizeOrder(order: StoredOrder): Order {
  const { trackingTokenHash: _hidden, ...safe } = order;
  void _hidden;
  return safe;
}

export function sanitizeUser(user: StoredStaffUser): PublicStaffUser {
  const { passwordHash: _h, passwordSalt: _s, ...safe } = user;
  void _h;
  void _s;
  return {
    ...safe,
    matricule: safe.matricule || safe.username.toUpperCase(),
    phone: safe.phone ?? null,
    approvalStatus: safe.approvalStatus ?? 'approved',
  };
}

export function sanitizeCustomer(user: StoredCustomerUser): PublicCustomerUser {
  const { passwordHash: _h, passwordSalt: _s, ...safe } = user;
  void _h;
  void _s;
  return {
    ...safe,
    customerCode: safe.customerCode || undefined,
    defaultAddress: safe.defaultAddress || '',
    language: safe.language === 'en' ? 'en' : 'fr',
  };
}

export function getCustomerOrders(customer: Pick<PublicCustomerUser, 'id' | 'email'>): Order[] {
  const normalizedEmail = customer.email.trim().toLowerCase();
  return getStore()
    .orders.filter((o) => {
      if (o.customerId && o.customerId === customer.id) return true;
      if (normalizedEmail && o.customerEmail && o.customerEmail.trim().toLowerCase() === normalizedEmail) {
        return true;
      }
      return false;
    })
    .map(sanitizeOrder)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function getCustomerReservations(
  customer: Pick<PublicCustomerUser, 'id' | 'email'>
): ReservationRequest[] {
  const normalizedEmail = customer.email.trim().toLowerCase();
  const list = getStore().reservations;
  if (!Array.isArray(list)) return [];
  return list
    .filter((r) => {
      if (r.customerId && r.customerId === customer.id) return true;
      if (normalizedEmail && r.customerEmail && r.customerEmail.trim().toLowerCase() === normalizedEmail) {
        return true;
      }
      return false;
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function createOrderServerSide(params: {
  idempotencyKey: string;
  tableCode?: string | null;
  fulfillment: FulfillmentType;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  customerId?: string | null;
  deliveryAddress?: string | null;
  paymentMethod: PaymentMethod;
  paymentMobileProvider?: MobileMoneyProvider | null;
  paymentMobilePhone?: string | null;
  paymentMobileReference?: string | null;
  paymentCardBrand?: CardBrand | null;
  paymentCardLast4?: string | null;
  paymentCardHolder?: string | null;
  notes?: string;
  items: { menuItemId: string; quantity: number; note?: string }[];
  source: 'client_qr' | 'serveur';
  actor?: { id: string; fullName: string };
}): { order: StoredOrder; trackingToken: string | null; duplicate: boolean } {
  const store = getStore();

  // Protection stricte contre les doublons (idempotence)
  const existing = store.orders.find((o) => o.idempotencyKey === params.idempotencyKey);
  if (existing) {
    return { order: existing, trackingToken: null, duplicate: true };
  }

  let tableId: string | null = null;
  let tableCode: string | null = null;
  let tableLabel: string | null = null;

  if (params.fulfillment === 'sur_place') {
    const cleanCode = (params.tableCode || '').trim().toUpperCase();
    const tbl = store.tables.find((t) => t.code.toUpperCase() === cleanCode && t.isActive);
    if (!tbl) {
      throw new Error('Table invalide ou inactive. Veuillez sélectionner une table valide.');
    }
    tableId = tbl.id;
    tableCode = tbl.code;
    tableLabel = tbl.label;
  } else {
    const name = (params.customerName || '').trim();
    const phone = (params.customerPhone || '').trim();
    if (name.length < 2 || phone.length < 6) {
      throw new Error('Nom et numéro de téléphone obligatoires pour une commande à emporter ou en livraison.');
    }
    if (params.fulfillment === 'livraison' && (params.deliveryAddress || '').trim().length < 5) {
      throw new Error('Veuillez renseigner l’adresse de livraison ou un lien de position GPS.');
    }
  }

  if (!params.items || params.items.length === 0) {
    throw new Error('Votre panier est vide.');
  }

  // Calcul des prix et totaux STRICTEMENT côté serveur
  const computedItems: OrderItem[] = [];
  for (const reqItem of params.items) {
    const qty = Math.floor(Number(reqItem.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
      throw new Error('Quantité invalide (entre 1 et 50).');
    }
    const menuItem = store.menuItems.find((m) => m.id === reqItem.menuItemId);
    if (!menuItem) {
      throw new Error('Un plat sélectionné n’existe plus au menu.');
    }
    if (!menuItem.isAvailable) {
      throw new Error(`« ${menuItem.name} » est actuellement épuisé.`);
    }
    if (menuItem.priceMinor <= 0) {
      throw new Error(
        `Le tarif de « ${menuItem.name} » n’a pas encore été confirmé par la direction. Contactez le restaurant ou demandez au serveur.`
      );
    }
    computedItems.push(makeOrderItem(menuItem, qty, (reqItem.note || '').trim().slice(0, 160)));
  }

  const totalMinor = computedItems.reduce((sum, i) => sum + i.lineTotalMinor, 0);
  if (totalMinor <= 0) {
    throw new Error('Le montant de la commande est invalide.');
  }

  store.orderSeq += 1;
  const nowIso = new Date().toISOString();
  const trackingToken = crypto.randomBytes(18).toString('base64url');
  const isWaiterOrder = params.source === 'serveur' && Boolean(params.actor);
  const usedOrderIds = collectAllIdentifiers(store);

  const newOrder: StoredOrder = {
    id: crypto.randomUUID(),
    orderCode: generateOrderCode(usedOrderIds),
    idempotencyKey: params.idempotencyKey,
    trackingTokenHash: hashTrackingToken(trackingToken),
    tableId,
    tableCode,
    tableLabel,
    fulfillment: params.fulfillment,
    customerName:
      params.fulfillment === 'sur_place'
        ? null
        : (params.customerName || '').trim().slice(0, 80),
    customerPhone:
      params.fulfillment === 'sur_place'
        ? null
        : (params.customerPhone || '').trim().slice(0, 30),
    customerEmail: params.customerEmail ? params.customerEmail.trim().toLowerCase().slice(0, 120) : null,
    customerId: params.customerId || null,
    deliveryAddress:
      params.fulfillment !== 'sur_place'
        ? (params.deliveryAddress || '').trim().slice(0, 400) || null
        : null,
    paymentMethod: params.paymentMethod,
    paymentMobileProvider: params.paymentMethod === 'mobile_money' ? params.paymentMobileProvider || null : null,
    paymentMobilePhone:
      params.paymentMethod === 'mobile_money'
        ? (params.paymentMobilePhone || '').trim().slice(0, 30) || null
        : null,
    paymentMobileReference:
      params.paymentMethod === 'mobile_money'
        ? (params.paymentMobileReference || '').trim().slice(0, 64) || null
        : null,
    paymentCardBrand: params.paymentMethod === 'carte' ? params.paymentCardBrand || null : null,
    paymentCardLast4:
      params.paymentMethod === 'carte'
        ? (params.paymentCardLast4 || '').replace(/\D/g, '').slice(-4) || null
        : null,
    paymentCardHolder:
      params.paymentMethod === 'carte'
        ? (params.paymentCardHolder || '').trim().slice(0, 80) || null
        : null,
    // Règle métier absolue : aucune commande client n'entre en cuisine sans validation serveur
    status: isWaiterOrder ? 'validee_cuisine' : 'en_attente_serveur',
    items: computedItems,
    totalMinor,
    currency: store.restaurant.currency,
    notes: (params.notes || '').trim().slice(0, 300),
    source: params.source,
    createdAt: nowIso,
    validatedById: isWaiterOrder ? params.actor!.id : null,
    validatedByName: isWaiterOrder ? params.actor!.fullName : null,
    validatedAt: isWaiterOrder ? nowIso : null,
    readyById: null,
    readyByName: null,
    readyAt: null,
    servedById: null,
    servedByName: null,
    servedAt: null,
    driverId: null,
    driverName: null,
    driverPhone: null,
    deliveryStatus: params.fulfillment === 'livraison' ? 'en_attente_livreur' : null,
    driverAssignedAt: null,
    deliveredAt: null,
    paidAt: null,
    receiptNumber: null,
    payment: null,
    refusalReason: null,
    refusedByName: null,
    refusedAt: null,
    cancellation: null,
  };

  store.orders.unshift(newOrder);
  persistStore(store);

  publishEvent({
    type: 'order_created',
    orderId: newOrder.id,
    orderCode: newOrder.orderCode,
    status: newOrder.status,
  });

  return { order: newOrder, trackingToken, duplicate: false };
}

export function transitionValidateOrder(orderId: string, actor: { id: string; fullName: string }): StoredOrder {
  const store = getStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Commande introuvable.');
  if (order.status !== 'en_attente_serveur') {
    throw new Error('Seule une commande en attente peut être validée.');
  }
  order.status = 'validee_cuisine';
  order.validatedById = actor.id;
  order.validatedByName = actor.fullName;
  order.validatedAt = new Date().toISOString();
  persistStore(store);
  publishEvent({ type: 'order_updated', orderId: order.id, orderCode: order.orderCode, status: order.status });
  return order;
}

export function transitionRefuseOrder(
  orderId: string,
  reason: string,
  actor: { id: string; fullName: string }
): StoredOrder {
  const store = getStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Commande introuvable.');
  if (order.status !== 'en_attente_serveur') {
    throw new Error('Seule une commande en attente peut être refusée.');
  }
  const cleanReason = reason.trim();
  if (cleanReason.length < 3) {
    throw new Error('Veuillez indiquer le motif du refus.');
  }
  order.status = 'refusee';
  order.refusalReason = cleanReason.slice(0, 240);
  order.refusedByName = actor.fullName;
  order.refusedAt = new Date().toISOString();
  persistStore(store);
  publishEvent({ type: 'order_updated', orderId: order.id, orderCode: order.orderCode, status: order.status });
  return order;
}

export function transitionReadyOrder(orderId: string, actor: { id: string; fullName: string }): StoredOrder {
  const store = getStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Commande introuvable.');
  if (order.status !== 'validee_cuisine') {
    throw new Error('Seule une commande validée en cuisine peut être marquée prête.');
  }
  order.status = 'prete';
  order.readyById = actor.id;
  order.readyByName = actor.fullName;
  order.readyAt = new Date().toISOString();
  persistStore(store);
  publishEvent({ type: 'order_updated', orderId: order.id, orderCode: order.orderCode, status: order.status });
  return order;
}

export function transitionServedOrder(orderId: string, actor: { id: string; fullName: string }): StoredOrder {
  const store = getStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Commande introuvable.');
  if (order.status !== 'prete') {
    throw new Error('La commande doit d’abord être marquée prête par la cuisine.');
  }
  order.status = 'servie';
  order.servedById = actor.id;
  order.servedByName = actor.fullName;
  order.servedAt = new Date().toISOString();
  persistStore(store);
  publishEvent({ type: 'order_updated', orderId: order.id, orderCode: order.orderCode, status: order.status });
  return order;
}

export function transitionDeliveryOrder(params: {
  orderId: string;
  action: 'claim' | 'deliver' | 'assign';
  actor: { id: string; fullName: string; role: StaffRole; phone?: string | null };
  driver?: { id: string; fullName: string; phone?: string | null } | null;
  driverPhoneOverride?: string | null;
}): StoredOrder {
  const store = getStore();
  const order = store.orders.find((o) => o.id === params.orderId);
  if (!order) throw new Error('Commande introuvable.');
  if (order.fulfillment !== 'livraison') {
    throw new Error('Cette commande n’est pas une livraison.');
  }
  if (order.status === 'refusee' || order.status === 'annulee' || order.status === 'en_attente_serveur') {
    throw new Error('Cette commande ne peut pas encore être prise en charge en livraison.');
  }

  const nowIso = new Date().toISOString();
  const cleanOverridePhone = (params.driverPhoneOverride || '').trim().slice(0, 30) || null;

  if (params.action === 'assign') {
    if (params.actor.role !== 'gerant' && params.actor.role !== 'serveur') {
      throw new Error('Seul un gérant ou un serveur peut assigner un livreur.');
    }
    if (!params.driver) {
      throw new Error('Veuillez sélectionner un livreur.');
    }
    order.driverId = params.driver.id;
    order.driverName = params.driver.fullName;
    order.driverPhone = cleanOverridePhone || params.driver.phone || null;
    order.driverAssignedAt = nowIso;
    if (order.deliveryStatus !== 'livree') {
      order.deliveryStatus = order.status === 'prete' || order.status === 'servie' ? 'en_cours' : 'en_attente_livreur';
    }
    persistStore(store);
    publishEvent({ type: 'order_updated', orderId: order.id, orderCode: order.orderCode, status: order.status });
    return order;
  }

  if (params.action === 'claim') {
    if (order.deliveryStatus === 'livree') {
      throw new Error('Cette livraison est déjà terminée.');
    }
    if (order.driverId && order.driverId !== params.actor.id && params.actor.role === 'livreur') {
      throw new Error(`Cette livraison est déjà prise en charge par ${order.driverName || 'un autre livreur'}.`);
    }
    order.driverId = params.actor.id;
    order.driverName = params.actor.fullName;
    order.driverPhone = cleanOverridePhone || params.actor.phone || order.driverPhone || null;
    order.driverAssignedAt = nowIso;
    order.deliveryStatus = 'en_cours';
    // Synchronise aussi le téléphone sur le profil livreur s'il était vide
    if (cleanOverridePhone) {
      const storedActor = store.staffUsers.find((u) => u.id === params.actor.id);
      if (storedActor && !storedActor.phone) {
        storedActor.phone = cleanOverridePhone;
      }
    }
    persistStore(store);
    publishEvent({ type: 'order_updated', orderId: order.id, orderCode: order.orderCode, status: order.status });
    return order;
  }

  // action === 'deliver'
  if (order.deliveryStatus === 'livree') {
    throw new Error('Cette livraison est déjà marquée comme livrée.');
  }
  if (params.actor.role === 'livreur' && order.driverId && order.driverId !== params.actor.id) {
    throw new Error(`Seul ${order.driverName || 'le livreur assigné'} peut clôturer cette livraison.`);
  }
  if (!order.driverId) {
    order.driverId = params.actor.id;
    order.driverName = params.actor.fullName;
    order.driverPhone = cleanOverridePhone || params.actor.phone || null;
    order.driverAssignedAt = nowIso;
  } else if (cleanOverridePhone) {
    order.driverPhone = cleanOverridePhone;
  }
  order.deliveryStatus = 'livree';
  order.deliveredAt = nowIso;
  if (order.status === 'prete') {
    order.status = 'servie';
    order.servedById = params.actor.id;
    order.servedByName = params.actor.fullName;
    order.servedAt = nowIso;
  }
  persistStore(store);
  publishEvent({ type: 'order_updated', orderId: order.id, orderCode: order.orderCode, status: order.status });
  return order;
}

export function recordOrderPayment(params: {
  orderId: string;
  method: PaymentMethod;
  amountTenderedMinor?: number | null;
  mobileProvider?: MobileMoneyProvider | null;
  mobilePhone?: string | null;
  mobileReference?: string | null;
  cardBrand?: CardBrand | null;
  cardLast4?: string | null;
  cardHolder?: string | null;
  actor: { id: string; fullName: string };
}): StoredOrder {
  const store = getStore();
  const order = store.orders.find((o) => o.id === params.orderId);
  if (!order) throw new Error('Commande introuvable.');
  if (order.status === 'payee') {
    throw new Error('Cette commande est déjà encaissée.');
  }
  if (order.status === 'refusee' || order.status === 'annulee') {
    throw new Error('Impossible d’encaisser une commande refusée ou annulée.');
  }
  if (order.status === 'en_attente_serveur') {
    throw new Error('La commande doit d’abord être validée par un serveur.');
  }

  let amountTenderedMinor: number | null = null;
  let changeDueMinor: number | null = null;
  let mobileProvider: MobileMoneyProvider | null = null;
  let mobilePhone: string | null = null;
  let mobileReference: string | null = null;
  let cardBrand: CardBrand | null = null;
  let cardLast4: string | null = null;
  let cardHolder: string | null = null;

  if (params.method === 'especes') {
    const tendered = Math.round(Number(params.amountTenderedMinor));
    if (!Number.isFinite(tendered) || tendered < order.totalMinor) {
      throw new Error('Le montant reçu en espèces est insuffisant.');
    }
    amountTenderedMinor = tendered;
    changeDueMinor = tendered - order.totalMinor;
  } else if (params.method === 'carte') {
    if (!params.cardBrand) {
      throw new Error('Veuillez choisir le réseau de carte bancaire.');
    }
    const cleanLast4 = (params.cardLast4 || '').replace(/\D/g, '').slice(-4);
    if (cleanLast4.length < 4) {
      throw new Error('Veuillez saisir les 4 derniers chiffres de la carte.');
    }
    cardBrand = params.cardBrand;
    cardLast4 = cleanLast4;
    cardHolder = (params.cardHolder || '').trim().slice(0, 80) || null;
  } else {
    const ref = (params.mobileReference || '').trim();
    if (!params.mobileProvider) {
      throw new Error('Veuillez choisir l’opérateur Mobile Money.');
    }
    if (ref.length < 4) {
      throw new Error('La référence de transaction Mobile Money est obligatoire (vérification manuelle).');
    }
    mobileProvider = params.mobileProvider;
    mobilePhone = (params.mobilePhone || '').trim().slice(0, 30) || null;
    mobileReference = ref.slice(0, 64);
  }

  const nowIso = new Date().toISOString();
  const year = new Date().getFullYear();
  store.receiptSeq += 1;
  const usedReceiptIds = collectAllIdentifiers(store);
  order.receiptNumber = generateReceiptNumber(usedReceiptIds, year);
  order.paymentMethod = params.method;
  order.paymentMobileProvider = mobileProvider;
  order.paymentMobilePhone = mobilePhone;
  order.paymentMobileReference = mobileReference;
  order.paymentCardBrand = cardBrand;
  order.paymentCardLast4 = cardLast4;
  order.paymentCardHolder = cardHolder;
  order.status = 'payee';
  order.paidAt = nowIso;
  order.payment = {
    method: params.method,
    amountDueMinor: order.totalMinor,
    amountTenderedMinor,
    changeDueMinor,
    mobileProvider,
    mobilePhone,
    mobileReference,
    cardBrand,
    cardLast4,
    cardHolder,
    cashierId: params.actor.id,
    cashierName: params.actor.fullName,
    paidAt: nowIso,
  };

  persistStore(store);
  publishEvent({ type: 'order_updated', orderId: order.id, orderCode: order.orderCode, status: order.status });
  return order;
}

export function cancelOrderWithAudit(params: {
  orderId: string;
  reason: string;
  actor: { id: string; fullName: string; role: StaffRole };
}): StoredOrder {
  const store = getStore();
  const order = store.orders.find((o) => o.id === params.orderId);
  if (!order) throw new Error('Commande introuvable.');
  if (order.status === 'annulee') {
    throw new Error('Cette commande est déjà annulée.');
  }
  const cleanReason = params.reason.trim();
  if (cleanReason.length < 3) {
    throw new Error('Le motif d’annulation est obligatoire (minimum 3 caractères).');
  }

  const record: CancellationRecord = {
    id: crypto.randomUUID(),
    orderId: order.id,
    orderCode: order.orderCode,
    previousStatus: order.status,
    reason: cleanReason.slice(0, 300),
    authorId: params.actor.id,
    authorName: params.actor.fullName,
    authorRole: params.actor.role,
    amountMinor: order.totalMinor,
    currency: order.currency,
    createdAt: new Date().toISOString(),
  };

  order.status = 'annulee';
  order.cancellation = record;
  store.cancellations.unshift(record);

  persistStore(store);
  publishEvent({ type: 'order_updated', orderId: order.id, orderCode: order.orderCode, status: order.status });
  return order;
}

export function createDailyClosing(params: {
  cashDeclaredMinor: number;
  notes?: string;
  actor: { id: string; fullName: string };
}): DailyClosing {
  const store = getStore();
  const today = new Date().toISOString().slice(0, 10);

  const todayPaid = store.orders.filter(
    (o) => o.status === 'payee' && o.paidAt && o.paidAt.slice(0, 10) === today && o.payment
  );
  const todayCancelled = store.orders.filter(
    (o) => o.status === 'annulee' && o.cancellation && o.cancellation.createdAt.slice(0, 10) === today
  );

  let cashExpectedMinor = 0;
  const mobileMoneyByProvider: Record<MobileMoneyProvider, number> = {
    mpesa: 0,
    airtel_money: 0,
    orange_money: 0,
    afrimoney: 0,
  };
  const cardByBrand: Record<CardBrand, number> = {
    visa: 0,
    mastercard: 0,
    amex: 0,
    unionpay: 0,
  };

  for (const o of todayPaid) {
    if (o.payment?.method === 'especes') {
      cashExpectedMinor += o.payment.amountDueMinor;
    } else if (o.payment?.method === 'carte') {
      const brand = o.payment.cardBrand || 'visa';
      cardByBrand[brand] += o.payment.amountDueMinor;
    } else if (o.payment?.method === 'mobile_money' && o.payment.mobileProvider) {
      mobileMoneyByProvider[o.payment.mobileProvider] += o.payment.amountDueMinor;
    }
  }

  const mobileMoneyTotalMinor = Object.values(mobileMoneyByProvider).reduce((a, b) => a + b, 0);
  const cardTotalMinor = Object.values(cardByBrand).reduce((a, b) => a + b, 0);
  const cashDeclaredMinor = Math.max(0, Math.round(Number(params.cashDeclaredMinor) || 0));

  const closing: DailyClosing = {
    id: crypto.randomUUID(),
    businessDate: today,
    closedAt: new Date().toISOString(),
    closedById: params.actor.id,
    closedByName: params.actor.fullName,
    ordersPaidCount: todayPaid.length,
    ordersCancelledCount: todayCancelled.length,
    cashExpectedMinor,
    cashDeclaredMinor,
    cashVarianceMinor: cashDeclaredMinor - cashExpectedMinor,
    mobileMoneyByProvider,
    mobileMoneyTotalMinor,
    cardByBrand,
    cardTotalMinor,
    totalNetMinor: cashExpectedMinor + mobileMoneyTotalMinor + cardTotalMinor,
    currency: store.restaurant.currency,
    notes: (params.notes || '').trim().slice(0, 300),
  };

  store.closings.unshift(closing);
  persistStore(store);
  publishEvent({ type: 'closing_created' });
  return closing;
}

export function buildManagerReport(): ManagerReport {
  const store = getStore();
  const today = new Date().toISOString().slice(0, 10);

  const isToday = (iso: string | null) => Boolean(iso && iso.slice(0, 10) === today);

  const paidOrders = store.orders.filter((o) => o.status === 'payee' && isToday(o.paidAt));
  const cancelledToday = store.orders.filter(
    (o) => o.status === 'annulee' && isToday(o.cancellation?.createdAt ?? o.createdAt)
  );
  const refusedToday = store.orders.filter((o) => o.status === 'refusee' && isToday(o.refusedAt ?? o.createdAt));

  let cashTotalMinor = 0;
  const mobileMoneyByProvider: Record<MobileMoneyProvider, number> = {
    mpesa: 0,
    airtel_money: 0,
    orange_money: 0,
    afrimoney: 0,
  };
  const cardByBrand: Record<CardBrand, number> = {
    visa: 0,
    mastercard: 0,
    amex: 0,
    unionpay: 0,
  };

  const hourlyMap = new Map<string, { totalMinor: number; orders: number }>();
  const itemMap = new Map<string, { quantity: number; revenueMinor: number }>();

  for (const o of paidOrders) {
    if (o.payment?.method === 'especes') {
      cashTotalMinor += o.payment.amountDueMinor;
    } else if (o.payment?.method === 'carte') {
      const brand = o.payment.cardBrand || 'visa';
      cardByBrand[brand] += o.payment.amountDueMinor;
    } else if (o.payment?.method === 'mobile_money' && o.payment.mobileProvider) {
      mobileMoneyByProvider[o.payment.mobileProvider] += o.payment.amountDueMinor;
    }

    const hourKey = `${String(new Date(o.paidAt || o.createdAt).getHours()).padStart(2, '0')}h`;
    const currHour = hourlyMap.get(hourKey) || { totalMinor: 0, orders: 0 };
    currHour.totalMinor += o.totalMinor;
    currHour.orders += 1;
    hourlyMap.set(hourKey, currHour);

    for (const item of o.items) {
      const currItem = itemMap.get(item.name) || { quantity: 0, revenueMinor: 0 };
      currItem.quantity += item.quantity;
      currItem.revenueMinor += item.lineTotalMinor;
      itemMap.set(item.name, currItem);
    }
  }

  const mobileMoneyTotalMinor = Object.values(mobileMoneyByProvider).reduce((a, b) => a + b, 0);
  const cardTotalMinor = Object.values(cardByBrand).reduce((a, b) => a + b, 0);
  const salesNetMinor = cashTotalMinor + mobileMoneyTotalMinor + cardTotalMinor;
  const cancelledAmountMinor = cancelledToday.reduce((acc, o) => acc + o.totalMinor, 0);

  // Temps moyen de préparation (validation serveur -> prête cuisine)
  const prepDurations = store.orders
    .filter((o) => o.validatedAt && o.readyAt && o.status !== 'refusee')
    .map((o) => (new Date(o.readyAt!).getTime() - new Date(o.validatedAt!).getTime()) / 60_000)
    .filter((m) => m >= 0 && m < 240);

  // Temps moyen de service (prête cuisine -> servie serveur)
  const serviceDurations = store.orders
    .filter((o) => o.readyAt && o.servedAt && o.status !== 'refusee')
    .map((o) => (new Date(o.servedAt!).getTime() - new Date(o.readyAt!).getTime()) / 60_000)
    .filter((m) => m >= 0 && m < 240);

  const avg = (arr: number[]) =>
    arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : null;

  const hourlySales = Array.from(hourlyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([hour, data]) => ({ hour, ...data }));

  const topItems = Array.from(itemMap.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 6);

  return {
    businessDate: today,
    currency: store.restaurant.currency,
    salesNetMinor,
    salesGrossMinor: salesNetMinor + cancelledAmountMinor,
    cancelledAmountMinor,
    paidCount: paidOrders.length,
    activeCount: store.orders.filter((o) =>
      (['en_attente_serveur', 'validee_cuisine', 'prete', 'servie'] as OrderStatus[]).includes(o.status)
    ).length,
    pendingWaiterCount: store.orders.filter((o) => o.status === 'en_attente_serveur').length,
    refusedCount: refusedToday.length,
    cancelledCount: cancelledToday.length,
    cashTotalMinor,
    cardTotalMinor,
    cardByBrand,
    mobileMoneyTotalMinor,
    mobileMoneyByProvider,
    avgPrepMinutes: avg(prepDurations),
    avgServiceMinutes: avg(serviceDurations),
    hourlySales,
    topItems,
    cancellations: store.cancellations.slice(0, 40),
    closings: store.closings.slice(0, 20),
  };
}

export function createReservationRequest(params: {
  idempotencyKey: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerId?: string | null;
  date: string;
  time: string;
  partySize: number;
  zone?: string;
  notes?: string;
  paymentChoice?: ReservationPaymentChoice;
  paymentMobileProvider?: MobileMoneyProvider | null;
  paymentMobilePhone?: string | null;
  paymentMobileReference?: string | null;
  paymentCardBrand?: CardBrand | null;
  paymentCardLast4?: string | null;
  paymentCardHolder?: string | null;
}): { reservation: ReservationRequest; duplicate: boolean } {
  const store = getStore();
  if (!Array.isArray(store.reservations)) {
    store.reservations = [];
  }

  const existing = store.reservations.find(
    (r) => r.idempotencyKey === params.idempotencyKey
  );
  if (existing) {
    return { reservation: existing, duplicate: true };
  }

  const nextSeq = (store.reservationSeq ?? 1000) + 1;
  store.reservationSeq = nextSeq;
  const paymentChoice: ReservationPaymentChoice = params.paymentChoice || 'express';
  const usedResvIds = collectAllIdentifiers(store);

  const reservation: ReservationRequest = {
    id: `res-${crypto.randomUUID()}`,
    reservationCode: generateReservationCode(usedResvIds),
    idempotencyKey: params.idempotencyKey,
    customerName: params.customerName.trim(),
    customerPhone: params.customerPhone.trim(),
    customerEmail: params.customerEmail ? params.customerEmail.trim().toLowerCase() : null,
    customerId: params.customerId || null,
    date: params.date,
    time: params.time,
    partySize: params.partySize,
    zone: (params.zone || 'Salle principale').trim(),
    notes: (params.notes || '').trim(),
    paymentChoice,
    paymentMobileProvider: paymentChoice === 'mobile_money' ? params.paymentMobileProvider || null : null,
    paymentMobilePhone:
      paymentChoice === 'mobile_money'
        ? (params.paymentMobilePhone || '').trim().slice(0, 30) || null
        : null,
    paymentMobileReference:
      paymentChoice === 'mobile_money'
        ? (params.paymentMobileReference || '').trim().slice(0, 64) || null
        : null,
    paymentCardBrand: paymentChoice === 'carte' ? params.paymentCardBrand || null : null,
    paymentCardLast4:
      paymentChoice === 'carte'
        ? (params.paymentCardLast4 || '').replace(/\D/g, '').slice(-4) || null
        : null,
    paymentCardHolder:
      paymentChoice === 'carte'
        ? (params.paymentCardHolder || '').trim().slice(0, 80) || null
        : null,
    voucherCode: null,
    voucherType: null,
    voucherGeneratedAt: null,
    status: 'en_attente',
    responseNote: null,
    assignedWaiterId: null,
    assignedWaiterName: null,
    validatedByName: null,
    validatedAt: null,
    createdAt: new Date().toISOString(),
  };

  store.reservations.unshift(reservation);
  persistStore(store);
  return { reservation, duplicate: false };
}

export function updateReservationStatus(
  id: string,
  status: ReservationStatus,
  options?: {
    responseNote?: string;
    assignedWaiterId?: string | null;
    assignedWaiterName?: string | null;
    validatedByName?: string | null;
    validatedAt?: string | null;
  }
): ReservationRequest | null {
  const store = getStore();
  if (!Array.isArray(store.reservations)) return null;
  const target = store.reservations.find((r) => r.id === id);
  if (!target) return null;
  target.status = status;
  if (options?.responseNote !== undefined) {
    target.responseNote = options.responseNote.trim() || null;
  }
  if (options?.assignedWaiterId !== undefined) {
    target.assignedWaiterId = options.assignedWaiterId || null;
  }
  if (options?.assignedWaiterName !== undefined) {
    target.assignedWaiterName = options.assignedWaiterName || null;
  }
  if (options?.validatedByName !== undefined) {
    target.validatedByName = options.validatedByName || null;
  }
  if (options?.validatedAt !== undefined) {
    target.validatedAt = options.validatedAt || null;
  }
  if (status === 'confirmee' && !target.voucherCode) {
    const choice: ReservationPaymentChoice = target.paymentChoice || 'express';
    const voucherType: ReservationVoucherType =
      choice === 'express' ? 'bon_paiement' : 'bon_confirmation';
    const usedVoucherIds = collectAllIdentifiers(store);
    target.paymentChoice = choice;
    target.voucherType = voucherType;
    target.voucherCode = generateVoucherCode(voucherType, usedVoucherIds);
    target.voucherGeneratedAt = new Date().toISOString();
  }
  persistStore(store);
  return target;
}

export function createCustomerInquiry(params: {
  idempotencyKey: string;
  type: InquiryType;
  name: string;
  phone: string;
  email: string;
  eventType?: string | null;
  preferredDate?: string | null;
  guests?: number | null;
  message: string;
}): { inquiry: CustomerInquiry; duplicate: boolean } {
  const store = getStore();
  if (!Array.isArray(store.inquiries)) {
    store.inquiries = [];
  }
  const existing = store.inquiries.find((i) => i.idempotencyKey === params.idempotencyKey);
  if (existing) {
    return { inquiry: existing, duplicate: true };
  }
  const nextSeq = (store.inquirySeq ?? 1000) + 1;
  store.inquirySeq = nextSeq;
  const usedInqIds = collectAllIdentifiers(store);

  const inquiry: CustomerInquiry = {
    id: `inq-${crypto.randomUUID()}`,
    inquiryCode: generateInquiryCode(usedInqIds),
    idempotencyKey: params.idempotencyKey,
    type: params.type,
    name: params.name.trim(),
    phone: params.phone.trim(),
    email: params.email.trim(),
    eventType: params.eventType || null,
    preferredDate: params.preferredDate || null,
    guests: params.guests ?? null,
    message: params.message.trim(),
    status: 'nouveau',
    createdAt: new Date().toISOString(),
  };

  store.inquiries.unshift(inquiry);
  persistStore(store);
  return { inquiry, duplicate: false };
}

export function updateInquiryStatus(
  id: string,
  status: InquiryStatus
): CustomerInquiry | null {
  const store = getStore();
  if (!Array.isArray(store.inquiries)) return null;
  const target = store.inquiries.find((i) => i.id === id);
  if (!target) return null;
  target.status = status;
  persistStore(store);
  return target;
}

export function getApprovedReviews(): PublicCustomerReview[] {
  const store = getStore();
  if (!Array.isArray(store.reviews)) return [];
  return store.reviews
    .filter((r) => r.status === 'approuve')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((r) => ({
      id: r.id,
      authorName: r.isAnonymous || !r.authorName ? 'Client anonyme' : r.authorName,
      isAnonymous: r.isAnonymous || !r.authorName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
    }));
}

export function getAllReviews(): CustomerReview[] {
  const store = getStore();
  if (!Array.isArray(store.reviews)) return [];
  const orderWeight: Record<CustomerReview['status'], number> = {
    en_attente: 0,
    approuve: 1,
    rejete: 2,
  };
  return store.reviews.slice().sort((a, b) => {
    const diff = orderWeight[a.status] - orderWeight[b.status];
    if (diff !== 0) return diff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function createCustomerReview(params: {
  rating: number;
  comment: string;
  isAnonymous: boolean;
  authorName?: string | null;
}): CustomerReview {
  const store = getStore();
  if (!Array.isArray(store.reviews)) {
    store.reviews = [];
  }
  const cleanName = params.isAnonymous
    ? null
    : (params.authorName || '').trim().slice(0, 80) || null;

  const review: CustomerReview = {
    id: `rev-${crypto.randomUUID()}`,
    authorName: cleanName,
    isAnonymous: params.isAnonymous || !cleanName,
    rating: Math.min(5, Math.max(1, Math.round(params.rating))),
    comment: params.comment.trim().slice(0, 600),
    status: 'en_attente',
    createdAt: new Date().toISOString(),
    reviewedAt: null,
    reviewedBy: null,
  };

  store.reviews.unshift(review);
  persistStore(store);
  publishEvent({ type: 'reviews_updated' });
  return review;
}

export function moderateCustomerReview(params: {
  id: string;
  action: 'approve' | 'reject' | 'delete';
  actorName: string;
}): { ok: boolean; review?: CustomerReview } {
  const store = getStore();
  if (!Array.isArray(store.reviews)) return { ok: false };
  const idx = store.reviews.findIndex((r) => r.id === params.id);
  if (idx === -1) return { ok: false };

  if (params.action === 'delete') {
    store.reviews.splice(idx, 1);
    persistStore(store);
    publishEvent({ type: 'reviews_updated' });
    return { ok: true };
  }

  const target = store.reviews[idx];
  target.status = params.action === 'approve' ? 'approuve' : 'rejete';
  target.reviewedAt = new Date().toISOString();
  target.reviewedBy = params.actorName;
  persistStore(store);
  publishEvent({ type: 'reviews_updated' });
  return { ok: true, review: target };
}

export function getPublicRestaurantPayload() {
  const store = getStore();
  if (!Array.isArray(store.experiences) || store.experiences.length === 0) {
    store.experiences = createDefaultExperiences();
  }
  return {
    restaurant: store.restaurant,
    categories: store.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    menuItems: store.menuItems.slice().sort((a, b) => a.sortOrder - b.sortOrder),
    tables: store.tables.filter((t) => t.isActive),
    experiences: store.experiences,
    needsInitialSetup: !store.staffUsers.some(
      (u) => u.role === 'gerant' && u.isActive && (u.approvalStatus ?? 'approved') === 'approved'
    ),
  };
}

export function updateCurrency(newCurrency: CurrencyCode): void {
  const store = getStore();
  if (store.restaurant.currency === newCurrency) return;
  const rate = store.restaurant.usdRateFc || 2850;
  // Convertit proprement les prix catalogue pour conserver des tarifs cohérents
  store.menuItems = store.menuItems.map((item) => {
    if (newCurrency === 'USD') {
      // FC -> cents USD
      const cents = Math.max(50, Math.round((item.priceMinor / rate) * 20) * 5);
      return { ...item, priceMinor: cents };
    } else {
      // cents USD -> FC arrondi à 500 FC
      const fc = Math.max(1000, Math.round(((item.priceMinor / 100) * rate) / 500) * 500);
      return { ...item, priceMinor: fc };
    }
  });
  store.restaurant.currency = newCurrency;
}

export function findOrderByReceiptOrCode(rawCode: string): Order | null {
  const needle = rawCode.trim().toUpperCase();
  if (!needle) return null;
  const store = getStore();
  const match = store.orders.find(
    (o) =>
      (o.receiptNumber && o.receiptNumber.trim().toUpperCase() === needle) ||
      o.orderCode.trim().toUpperCase() === needle
  );
  return match ? sanitizeOrder(match) : null;
}

export function findReservationByVoucherCode(rawCode: string): ReservationRequest | null {
  const needle = rawCode.trim().toUpperCase();
  if (!needle) return null;
  const store = getStore();
  if (!Array.isArray(store.reservations)) return null;
  const match = store.reservations.find(
    (r) =>
      (r.voucherCode && r.voucherCode.trim().toUpperCase() === needle) ||
      r.reservationCode.trim().toUpperCase() === needle
  );
  if (!match) return null;
  return {
    ...match,
    idempotencyKey: '',
  };
}

