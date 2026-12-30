import type { OrderStatus, ReservationStatus, SiteLanguage } from '@/lib/types';

export interface Translations {
  nav: {
    home: string;
    story: string;
    menu: string;
    reservation: string;
    events: string;
    gallery: string;
    contact: string;
    order: string;
    admin: string;
    signIn: string;
    myProfile: string;
    discover: string;
    ordersDelivery: string;
    designedBy: string;
    openMenuAria: string;
  };
  landing: {
    prevSlide: string;
    nextSlide: string;
    tabReservations: string;
    tabExperiences: string;
    guestsLabel: string;
    dateLabel: string;
    timeLabel: string;
    allHours: string;
    reserveBtn: string;
    welcome: string;
    hoursInfoBtn: string;
    teppanyakiLabel: string;
    teppanyakiHours: string;
    publishedHoursLabel: string;
    publishedHoursValue: string;
    bookingNote: string;
    fullBookingPage: string;
    contactUs: string;
    bookTable: string;
    exploreMenu: string;
    orderOnline: string;
    quickBookingTitle: string;
    date: string;
    time: string;
    guests: string;
    reserveNow: string;
    newsTitle: string;
    newsSubtitle: string;
    requestEvent: string;
    readNews: string;
    closeNews: string;
    signatureEyebrow: string;
    signatureTitle: string;
    signatureSubtitle: string;
    mistSubtitle: string;
    galleryEyebrow: string;
    galleryTitle: string;
    openGallery: string;
    googleRatingNote: string;
    appreciatedPoints: string;
    pointFood: string;
    pointWelcome: string;
    pointService: string;
    pointDecor: string;
    reviewsEyebrow: string;
    reviewsTitle: string;
    reviewsIntro: string;
    noReviewsTitle: string;
    noReviews: string;
    anonymousGuest: string;
    leaveReview: string;
    leaveReviewSub: string;
    yourRating: string;
    stayAnonymous: string;
    yourName: string;
    yourNamePlaceholder: string;
    yourComment: string;
    yourCommentPlaceholder: string;
    sendingReview: string;
    sendReview: string;
    viewAllMenu: string;
    reviewSuccessMsg: string;
    reviewErrorMsg: string;
  };
  menu: {
    eyebrow: string;
    title: string;
    subtitle: string;
    pendingPricesNoticeBefore: string;
    pendingPricesTag: string;
    pendingPricesNoticeAfter: string;
    searchPlaceholder: string;
    availableOnly: string;
    all: string;
    allCategories: string;
    available: string;
    unavailable: string;
    emptyState: string;
    orderCta: string;
    prepMin: string;
  };
  order: {
    eyebrow: string;
    title: string;
    subtitle: string;
    loadingMenu: string;
    menuUnavailable: string;
    retry: string;
    serviceModeLabel: string;
    dineIn: string;
    dineInHint: string;
    takeaway: string;
    takeawayHint: string;
    delivery: string;
    deliveryHint: string;
    selectTable: string;
    tableNumber: string;
    customerName: string;
    customerNamePlaceholder: string;
    customerPhone: string;
    customerEmail: string;
    customerEmailOptional: string;
    addressOptional: string;
    addressPlaceholder: string;
    deliveryLocationLabel: string;
    deliveryAddress: string;
    modeAddress: string;
    modeGps: string;
    gpsPlaceholder: string;
    useMyGps: string;
    locating: string;
    verifyOnMaps: string;
    paymentMethod: string;
    cash: string;
    mobileMoney: string;
    mobileMoneyHint: string;
    cashPickup: string;
    cashDelivery: string;
    cashCounter: string;
    mobilePickup: string;
    mobileCounter: string;
    noteTakeaway: string;
    noteDelivery: string;
    noteDineIn: string;
    placeholderTakeaway: string;
    placeholderDelivery: string;
    placeholderDineIn: string;
    itemNotePlaceholder: string;
    allLabel: string;
    pendingPrice: string;
    notes: string;
    notesPlaceholder: string;
    cartTitle: string;
    yourOrder: string;
    viewCart: string;
    closeCart: string;
    cartEmpty: string;
    add: string;
    total: string;
    estimatedTotal: string;
    submitOrder: string;
    signInToOrder: string;
    submitting: string;
    waiterValidationHint: string;
    trackTitle: string;
    trackSubtitle: string;
    trackButton: string;
    orderLabel: string;
    orderCodeLabel: string;
    newOrder: string;
    loginHint: string;
    loginRequiredReason: string;
    loginNow: string;
    signedInAs: string;
    viewHistory: string;
    refusalReason: string;
    cancelReason: string;
    refusedTitle: string;
    refusedFallback: string;
    cancelledTitle: string;
    cancelledFallback: string;
    receipt: string;
    stepWaiter: string;
    stepKitchen: string;
    stepReady: string;
    stepServed: string;
    stepPickedUp: string;
    stepDelivering: string;
    stepPaid: string;
    msgPendingWaiter: string;
    msgInKitchen: string;
    msgReadyTakeaway: string;
    msgReadyDelivery: string;
    msgReadyDineIn: string;
    msgServedTakeaway: string;
    msgServedDelivery: string;
    msgServedDineIn: string;
    msgPaid: string;
    msgOther: string;
    continueToTable: string;
    chooseTableTitle: string;
    chooseTableSubtitle: string;
    selectedTableLabel: string;
    backToCart: string;
    confirmAndSendOrder: string;
    tableRequiredError: string;
    tableBannerStep: string;
    tableBannerClose: string;
    waitingItemLabel: string;
    waitingItemNone: string;
    waitingItemHint: string;
    waitingItemNote: string;
    waitingItemIncluded: string;
    driverContactTitle: string;
    driverWaiting: string;
    driverEnRoute: string;
    driverDelivered: string;
    driverCall: string;
    driverWhatsapp: string;
    driverPhonePending: string;
    driverKeepPhoneNote: string;
    viewInvoice: string;
  };
  reservation: {
    eyebrow: string;
    title: string;
    pageSubtitle: string;
    subtitle: string;
    practicalInfo: string;
    hoursCheckNote: string;
    teppanyakiServices: string;
    service1: string;
    service2: string;
    service3: string;
    teppanyakiNote: string;
    name: string;
    namePlaceholder: string;
    phone: string;
    email: string;
    date: string;
    time: string;
    partySize: string;
    zone: string;
    notes: string;
    notesPlaceholder: string;
    manualValidationNote: string;
    submit: string;
    signInToReserve: string;
    submitting: string;
    loginRequiredReason: string;
    successTitle: string;
    successPrefix: string;
    successFor: string;
    personOne: string;
    personMany: string;
    successOn: string;
    successAt: string;
    successSentTo: string;
    importantLabel: string;
    importantBody1: string;
    importantBody2: string;
    newRequest: string;
    referenceLabel: string;
    close: string;
    cancel: string;
    errNamePhone: string;
    paymentChoiceLabel: string;
    payExpress: string;
    payExpressDesc: string;
    payOnline: string;
    payOnlineDesc: string;
    payMobileMoney: string;
    payMobileMoneyDesc: string;
    voucherNoticeExpress: string;
    voucherNoticeConfirmed: string;
    viewVoucherQr: string;
    voucherPaymentTitle: string;
    voucherConfirmTitle: string;
    voucherCodeLabel: string;
    voucherPrint: string;
  };
  history: {
    eyebrow: string;
    title: string;
    intro1: string;
    intro2: string;
    officialNote: string;
    exploreMenu: string;
    bookTable: string;
    pillarsTitle: string;
    pillar1Title: string;
    pillar1Text: string;
    pillar2Title: string;
    pillar2Text: string;
    pillar3Title: string;
    pillar3Text: string;
  };
  events: {
    eyebrow: string;
    title: string;
    subtitle: string;
    types: { title: string; text: string }[];
    formTitle: string;
    formText: string;
  };
  gallery: {
    eyebrow: string;
    title: string;
    subtitle: string;
    all: string;
    closeImage: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    subtitle: string;
    addressLabel: string;
    phonesLabel: string;
    emailLabel: string;
    whatsappBtn: string;
    hoursTitle: string;
    sendMessageTitle: string;
    mapTitle: string;
  };
  inquiry: {
    sentTitle: string;
    refLabel: string;
    sentBody: string;
    sendAnother: string;
    fullName: string;
    phone: string;
    email: string;
    eventType: string;
    preferredDate: string;
    guests: string;
    message: string;
    placeholderEvent: string;
    placeholderContact: string;
    sending: string;
    submit: string;
  };
  auth: {
    loginTitle: string;
    registerTitle: string;
    loginSubtitle: string;
    registerSubtitle: string;
    tabLogin: string;
    tabRegister: string;
    fullName: string;
    email: string;
    phone: string;
    defaultAddress: string;
    password: string;
    confirmPassword: string;
    submitLogin: string;
    submitRegister: string;
    loading: string;
    stayOnSiteNote: string;
    noAccount: string;
    haveAccount: string;
    switchToRegister: string;
    switchToLogin: string;
    errorGeneric: string;
  };
  profile: {
    drawerTitle: string;
    memberSince: string;
    tabOrders: string;
    tabReservations: string;
    tabSettings: string;
    activeOrders: string;
    pastOrders: string;
    noOrders: string;
    noOrdersCta: string;
    noReservations: string;
    noReservationsCta: string;
    partyOf: string;
    receiptLabel: string;
    refusedLabel: string;
    cancelledLabel: string;
    managerNote: string;
    assignedWaiter: string;
    allWaitersLabel: string;
    validatedBy: string;
    confirmedBannerTitle: string;
    refusedBannerTitle: string;
    viewBookings: string;
    editProfileTitle: string;
    fullName: string;
    phone: string;
    emailReadonly: string;
    defaultAddress: string;
    languageTitle: string;
    languageDesc: string;
    french: string;
    english: string;
    passwordSectionTitle: string;
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
    saveChanges: string;
    saving: string;
    savedSuccess: string;
    logout: string;
    close: string;
    refresh: string;
    orderCount: string;
    reservationCount: string;
    viewInvoice: string;
    viewVoucherQr: string;
    driverContactTitle: string;
    driverWaiting: string;
    driverEnRoute: string;
    driverDelivered: string;
    callDriver: string;
    whatsappDriver: string;
  };
}

const FR: Translations = {
  nav: {
    home: 'Accueil',
    story: 'Histoire',
    menu: 'Menu',
    reservation: 'Réservation',
    events: 'Événements',
    gallery: 'Galerie',
    contact: 'Contact',
    order: 'Commander',
    admin: 'Administration',
    signIn: 'Connexion',
    myProfile: 'Mon compte',
    discover: 'Découvrir',
    ordersDelivery: 'Commandes & livraison',
    designedBy: 'Conçu par CAEX – Cap pour l’Excellence',
    openMenuAria: 'Ouvrir le menu de navigation',
  },
  landing: {
    prevSlide: 'Image précédente',
    nextSlide: 'Image suivante',
    tabReservations: 'Réservations',
    tabExperiences: 'Expériences',
    guestsLabel: 'Nombre de personnes',
    dateLabel: 'Date de réservation',
    timeLabel: 'Horaire souhaité',
    allHours: 'Tous horaires',
    reserveBtn: 'Réserver',
    welcome: 'Bienvenue !',
    hoursInfoBtn: 'Horaires & informations — Jemi’s Cuisine',
    teppanyakiLabel: 'Services Teppanyaki :',
    teppanyakiHours: '1er service : 13h00 – 14h30 · 2e service : 19h00 – 20h30 · 3e service : 21h30 – 23h00.',
    publishedHoursLabel: 'Horaires publiés (à confirmer) :',
    publishedHoursValue: 'Lun–Jeu : 13h00 – 23h55 · Ven : 13h00 – 00h30 · Sam : 13h00 – 00h55 · Dim : 13h00 – 00h30.',
    bookingNote: 'Il est recommandé de réserver à l’avance. Toute demande reste en attente jusqu’à validation par l’établissement.',
    fullBookingPage: 'Page réservation complète',
    contactUs: 'Nous contacter',
    bookTable: 'Réserver une table',
    exploreMenu: 'Découvrir notre menu',
    orderOnline: 'Commander',
    quickBookingTitle: 'Réservation rapide',
    date: 'Date',
    time: 'Heure',
    guests: 'Couverts',
    reserveNow: 'Faire une demande',
    newsTitle: 'Actualités & moments de la maison',
    newsSubtitle: 'Événements, ambiance lounge et actualités de',
    requestEvent: 'Demander un événement',
    readNews: 'Lire l’actualité',
    closeNews: 'Fermer l’actualité',
    signatureEyebrow: 'Spécialités asiatiques & fusion',
    signatureTitle: 'Sélection de la maison',
    signatureSubtitle: 'Sushis, cuisine japonaise, plats végétariens et cocktails du lounge. Les prix individuels seront renseignés par la direction dès validation.',
    mistSubtitle: 'Qualité culinaire · Cadre lounge · Convivialité',
    galleryEyebrow: 'Galerie & Ambiance',
    galleryTitle: 'Un aperçu en images',
    openGallery: 'Ouvrir la galerie',
    googleRatingNote: 'Évaluation publique Google recensée lors de l’étude initiale (à actualiser).',
    appreciatedPoints: 'Points appréciés dans les retours publics',
    pointFood: '· Qualité et présentation des repas',
    pointWelcome: '· Accueil du personnel',
    pointService: '· Service',
    pointDecor: '· Décoration et ambiance musicale',
    reviewsEyebrow: 'Avis clients',
    reviewsTitle: 'Commentaires',
    reviewsIntro: 'Partagez votre expérience avec ou sans votre nom. Chaque commentaire est publié après validation par la direction.',
    noReviewsTitle: 'Aucun commentaire publié pour le moment',
    noReviews: 'Soyez le premier client à laisser votre avis. Il apparaîtra ici dès qu’il sera validé par le patron.',
    anonymousGuest: 'Client anonyme',
    leaveReview: 'Laisser un commentaire',
    leaveReviewSub: 'Aucun compte requis. Vous pouvez choisir de rester anonyme.',
    yourRating: 'Votre note',
    stayAnonymous: 'Rester anonyme',
    yourName: 'Votre nom',
    yourNamePlaceholder: 'Ex. Sarah M.',
    yourComment: 'Votre commentaire',
    yourCommentPlaceholder: 'Partagez votre avis sur les plats, l’accueil ou l’ambiance...',
    sendingReview: 'Envoi en cours...',
    sendReview: 'Envoyer le commentaire',
    viewAllMenu: 'Voir le menu',
    reviewSuccessMsg: 'Merci ! Votre commentaire a bien été envoyé et sera publié après validation par la direction.',
    reviewErrorMsg: 'Impossible d’envoyer votre commentaire.',
  },
  menu: {
    eyebrow: 'Carte numérique',
    title: 'Notre menu',
    subtitle: 'Sushis, woks, grillades teppanyaki et créations végétariennes préparés à la commande.',
    pendingPricesNoticeBefore: 'Les tarifs individuels affichés «',
    pendingPricesTag: 'Prix à confirmer',
    pendingPricesNoticeAfter: '» sont en attente de validation officielle par la direction. Ils sont modifiables à tout moment depuis l’espace d’administration.',
    searchPlaceholder: 'Rechercher un plat, sushi, cocktail…',
    availableOnly: 'Disponibles uniquement',
    all: 'Tout',
    allCategories: 'Toutes les catégories',
    available: 'Disponible',
    unavailable: 'Indisponible',
    emptyState: 'Aucun produit ne correspond à votre recherche.',
    orderCta: 'Commander en ligne',
    prepMin: 'min',
  },
  order: {
    eyebrow: 'Commande en ligne',
    title: 'Commander',
    subtitle: 'Sur place, à emporter ou en livraison à Gombe et Kinshasa.',
    loadingMenu: 'Chargement du menu…',
    menuUnavailable: 'Menu indisponible',
    retry: 'Réessayer',
    serviceModeLabel: 'Mode de commande',
    dineIn: 'Sur place',
    dineInHint: 'Service à table · Choisissez votre numéro de table.',
    takeaway: 'À emporter',
    takeawayHint: 'Retrait au comptoir · Nom et téléphone requis.',
    delivery: 'Livraison',
    deliveryHint: 'Livré chez vous · Nom, téléphone et adresse ou lien GPS requis.',
    selectTable: 'Choisir une table',
    tableNumber: 'Numéro de table',
    customerName: 'Nom complet *',
    customerNamePlaceholder: 'Votre nom',
    customerPhone: 'Téléphone *',
    customerEmail: 'E-mail (pour votre historique)',
    customerEmailOptional: 'E-mail (optionnel)',
    addressOptional: 'Adresse (optionnel)',
    addressPlaceholder: 'Commune, avenue, numéro, repère',
    deliveryLocationLabel: 'Lieu de livraison *',
    deliveryAddress: 'Adresse de livraison *',
    modeAddress: 'Adresse',
    modeGps: 'Lien / GPS',
    gpsPlaceholder: 'https://maps.google.com/... ou lien de position GPS',
    useMyGps: 'Utiliser ma position GPS',
    locating: 'Localisation en cours…',
    verifyOnMaps: 'Vérifier la position sur Google Maps',
    paymentMethod: 'Moyen de paiement souhaité',
    cash: 'Espèces',
    mobileMoney: 'Mobile Money',
    mobileMoneyHint: 'Aucun paiement n’est débité automatiquement ici. Vous réglerez via M-Pesa, Airtel Money, Orange Money ou Afrimoney et la caisse vérifiera manuellement votre référence.',
    cashPickup: 'Espèces au retrait',
    cashDelivery: 'Espèces à la livraison',
    cashCounter: 'Espèces à la caisse',
    mobilePickup: 'Mobile Money (vérification au retrait)',
    mobileCounter: 'Mobile Money (vérification caisse)',
    noteTakeaway: 'Note pour le retrait (optionnel)',
    noteDelivery: 'Instructions de livraison (optionnel)',
    noteDineIn: 'Note pour le serveur (optionnel)',
    placeholderTakeaway: 'Ex. Couverts inclus, retrait dans 30 min',
    placeholderDelivery: 'Ex. Appeler à l’arrivée, portail gris',
    placeholderDineIn: 'Ex. Servir les boissons immédiatement',
    itemNotePlaceholder: 'Précision (ex. sans piment, sauce à part)',
    allLabel: 'Tout',
    pendingPrice: 'À confirmer',
    notes: 'Instructions pour la cuisine',
    notesPlaceholder: 'Allergies, piment, cuisson…',
    cartTitle: 'Votre panier',
    yourOrder: 'Votre commande',
    viewCart: 'Voir mon panier',
    closeCart: 'Fermer le panier',
    cartEmpty: 'Votre panier est encore vide.',
    add: 'Ajouter',
    total: 'Total',
    estimatedTotal: 'Total indicatif (confirmé serveur)',
    submitOrder: 'Envoyer la commande',
    signInToOrder: 'Se connecter pour commander',
    submitting: 'Envoi en cours…',
    waiterValidationHint: 'Votre commande sera d’abord validée par un serveur avant d’être transmise en cuisine.',
    trackTitle: 'Suivi de commande',
    trackSubtitle: 'Votre commande passe par la validation du serveur, la cuisine et la caisse en direct.',
    trackButton: 'Suivre',
    orderLabel: 'Commande',
    orderCodeLabel: 'Référence',
    newOrder: 'Nouvelle commande',
    loginHint: 'Connexion requise à la validation finale pour passer une commande (sur place, à emporter ou livraison).',
    loginRequiredReason: 'Connexion requise pour finaliser votre commande (sur place, à emporter ou livraison). Votre panier est conservé.',
    loginNow: 'Se connecter',
    signedInAs: 'Commande rattachée au compte de',
    viewHistory: 'Voir mon historique',
    refusalReason: 'Motif du refus',
    cancelReason: 'Motif d’annulation',
    refusedTitle: 'Commande refusée :',
    refusedFallback: 'Veuillez vous adresser à un serveur.',
    cancelledTitle: 'Commande annulée :',
    cancelledFallback: 'Annulée en caisse.',
    receipt: 'Reçu',
    stepWaiter: 'Validation serveur',
    stepKitchen: 'En cuisine',
    stepReady: 'Prête',
    stepServed: 'Servie',
    stepPickedUp: 'Retirée',
    stepDelivering: 'En livraison',
    stepPaid: 'Payée',
    msgPendingWaiter: 'Un membre de l’équipe va confirmer votre commande avant l’envoi en cuisine.',
    msgInKitchen: 'Validée et en cours de préparation en cuisine.',
    msgReadyTakeaway: 'Votre commande à emporter est prête au comptoir.',
    msgReadyDelivery: 'Votre commande est prête pour l’expédition.',
    msgReadyDineIn: 'Votre commande est prête, elle arrive très vite.',
    msgServedTakeaway: 'Commande remise. Bon appétit !',
    msgServedDelivery: 'Commande en cours de livraison.',
    msgServedDineIn: 'Bon appétit ! Règlement à la caisse ou auprès du serveur.',
    msgPaid: 'Payée · Reçu',
    msgOther: 'Merci de votre compréhension.',
    continueToTable: 'Continuer — Choisir ma table',
    chooseTableTitle: 'Quelle est votre table ?',
    chooseTableSubtitle: 'Sélectionnez le nom ou le numéro de votre table puis validez votre commande.',
    selectedTableLabel: 'Table sélectionnée',
    backToCart: 'Retour au panier',
    confirmAndSendOrder: 'Valider la table et commander',
    tableRequiredError: 'Veuillez sélectionner votre table pour valider la commande sur place.',
    tableBannerStep: 'Étape 2 / 2 · Choix de votre table',
    tableBannerClose: 'Fermer le choix de la table',
    waitingItemLabel: 'Un truc en attendant ? (optionnel)',
    waitingItemNone: '— Aucun (passer directement aux plats)',
    waitingItemHint: 'L’article sélectionné sera servi en priorité et intégré à votre facture.',
    waitingItemNote: 'À servir en attendant',
    waitingItemIncluded: 'Inclus sur la facture',
    driverContactTitle: 'Contact avec votre livreur',
    driverWaiting: 'En attente de prise en charge par un livreur.',
    driverEnRoute: 'Votre livreur est en route avec votre commande.',
    driverDelivered: 'Commande livrée. Bon appétit !',
    driverCall: 'Appeler',
    driverWhatsapp: 'WhatsApp',
    driverPhonePending: 'Le numéro du livreur s’affichera dès la prise en charge.',
    driverKeepPhoneNote: 'Gardez votre téléphone joignable pour faciliter la livraison.',
    viewInvoice: 'Voir la facture',
  },
  reservation: {
    eyebrow: 'Table & Lounge',
    title: 'Réserver une table',
    pageSubtitle: 'Remplissez ce formulaire pour transmettre votre demande à l’établissement. Aucune réservation n’est considérée comme confirmée avant validation par notre équipe.',
    subtitle: 'Votre demande apparaît immédiatement auprès du gérant et des serveurs.',
    practicalInfo: 'Informations pratiques',
    hoursCheckNote: 'Horaires publiés à vérifier directement auprès de la direction.',
    teppanyakiServices: 'Services Teppanyaki',
    service1: 'Premier service',
    service2: 'Deuxième service',
    service3: 'Troisième service',
    teppanyakiNote: 'Il est recommandé de réserver à l’avance pour les sessions Teppanyaki (menu complet à 80 $ / personne).',
    name: 'Nom complet *',
    namePlaceholder: 'Votre nom',
    phone: 'Téléphone *',
    email: 'Adresse e-mail (optionnel)',
    date: 'Date',
    time: 'Heure',
    partySize: 'Pers.',
    zone: 'Espace souhaité',
    notes: 'Demandes particulières (optionnel)',
    notesPlaceholder: 'Allergies, table d’angle, occasion particulière…',
    manualValidationNote: 'Validation manuelle par l’établissement · Aucune confirmation automatique',
    submit: 'Transmettre la demande',
    signInToReserve: 'Se connecter pour réserver',
    submitting: 'Envoi…',
    loginRequiredReason: 'Connexion requise pour transmettre votre réservation. Vos informations sont conservées.',
    successTitle: 'Demande en attente de validation',
    successPrefix: 'Votre demande',
    successFor: 'pour',
    personOne: 'personne',
    personMany: 'personnes',
    successOn: 'le',
    successAt: 'à',
    successSentTo: 'a bien été transmise à',
    importantLabel: 'Important :',
    importantBody1: 'une réservation n’est confirmée qu’après validation de l’établissement par téléphone au',
    importantBody2: 'Pour une demande urgente, joignez directement le',
    newRequest: 'Nouvelle demande',
    referenceLabel: 'Référence',
    close: 'Fermer',
    cancel: 'Annuler',
    errNamePhone: 'Veuillez indiquer votre nom complet et votre numéro de téléphone.',
    paymentChoiceLabel: 'Mode de paiement souhaité',
    payExpress: 'Paiement express (sur place)',
    payExpressDesc: 'Un bon de paiement avec QR code et identifiant unique sera généré après confirmation.',
    payOnline: 'Paiement en ligne',
    payOnlineDesc: 'Un bon de confirmation de réservation avec QR code sera généré après validation.',
    payMobileMoney: 'Mobile Money',
    payMobileMoneyDesc: 'M-Pesa, Airtel, Orange ou Afrimoney — bon de confirmation avec QR code après validation.',
    voucherNoticeExpress: 'Bon de paiement avec QR code généré dès la confirmation du gérant.',
    voucherNoticeConfirmed: 'Bon de confirmation avec QR code généré dès la validation du gérant.',
    viewVoucherQr: 'Voir le bon (QR)',
    voucherPaymentTitle: 'Bon de paiement',
    voucherConfirmTitle: 'Bon de confirmation de réservation',
    voucherCodeLabel: 'Identifiant unique',
    voucherPrint: 'Imprimer le bon',
  },
  history: {
    eyebrow: 'Présentation & Identité',
    title: 'Notre histoire',
    intro1: 'est situé à la',
    intro2: 'L’établissement propose une expérience culinaire asiatique et fusion associée à une dimension restaurant-lounge, reconnue notamment pour sa cuisine japonaise, ses sushis, ses plats végétariens, ses boissons et ses cocktails.',
    officialNote: 'Le récit institutionnel complet, la genèse du restaurant et la présentation de l’équipe seront intégrés ici dès transmission des textes officiels par la direction.',
    exploreMenu: 'Découvrir notre menu',
    bookTable: 'Réserver une table',
    pillarsTitle: 'Les trois dimensions de notre positionnement',
    pillar1Title: 'Qualité culinaire',
    pillar1Text: 'Une offre asiatique et fusion mettant en avant sushis, spécialités japonaises, plats végétariens et cocktails soigneusement présentés.',
    pillar2Title: 'Cadre & ambiance',
    pillar2Text: 'Un restaurant-lounge au cœur de la Gombe offrant décoration soignée, atmosphère chaleureuse et ambiance musicale.',
    pillar3Title: 'Convivialité',
    pillar3Text: 'Un lieu de rencontre pensé autant pour les dîners intimes que pour les groupes, anniversaires et moments privés.',
  },
  events: {
    eyebrow: 'Demandes & Groupes',
    title: 'Événements',
    subtitle: 'Soumettez une demande de renseignements pour votre événement. Aucune prestation tarifée ni disponibilité n’est annoncée comme acquise avant retour de la direction.',
    types: [
      {
        title: 'Anniversaires',
        text: 'Organisez votre célébration dans un cadre chaleureux. Modalités et formules confirmées directement avec la direction.',
      },
      {
        title: 'Dîners en groupe',
        text: 'Tables adaptées pour les rencontres entre amis, en famille ou les repas d’affaires à la Gombe.',
      },
      {
        title: 'Rencontres privées',
        text: 'Demandes de renseignements pour vos moments réservés selon les disponibilités de l’espace lounge.',
      },
      {
        title: 'Soirées spéciales',
        text: 'Consultez la direction pour connaître la programmation et les prestations événementielles confirmées.',
      },
    ],
    formTitle: 'Demande de renseignements',
    formText: 'Indiquez le type d’événement, la date souhaitée et le nombre estimé de convives. Votre demande sera enregistrée afin que la direction vous réponde rapidement.',
  },
  gallery: {
    eyebrow: 'Photographies & Ambiance',
    title: 'Galerie',
    subtitle: 'Photographies officielles de la salle, des spectacles Teppanyaki, des sushis, dim sums, cocktails signature et cartes de',
    all: 'Tout',
    closeImage: 'Fermer l’image',
  },
  contact: {
    eyebrow: 'Gombe · Kinshasa',
    title: 'Contact',
    subtitle: 'Retrouvez toutes les coordonnées publiées, nos horaires indicatifs et notre formulaire de contact direct.',
    addressLabel: 'Adresse complète',
    phonesLabel: 'Téléphones',
    emailLabel: 'E-mail',
    whatsappBtn: 'Écrire sur WhatsApp',
    hoursTitle: 'Horaires publiés (à confirmer)',
    sendMessageTitle: 'Envoyer un message',
    mapTitle: 'Localisation · Galerie La Fontaine, Gombe',
  },
  inquiry: {
    sentTitle: 'Demande transmise',
    refLabel: 'Référence',
    sentBody: 'Votre message est enregistré et notre équipe vous recontactera au',
    sendAnother: 'Envoyer un autre message',
    fullName: 'Nom complet *',
    phone: 'Téléphone *',
    email: 'Adresse e-mail',
    eventType: 'Type d’événement',
    preferredDate: 'Date envisagée',
    guests: 'Convives estimés',
    message: 'Message *',
    placeholderEvent: 'Décrivez vos attentes, horaires souhaités et demandes particulières…',
    placeholderContact: 'Comment pouvons-nous vous aider ?',
    sending: 'Envoi…',
    submit: 'Envoyer la demande',
  },
  auth: {
    loginTitle: 'Connexion client',
    registerTitle: 'Créer un compte client',
    loginSubtitle: 'Retrouvez vos commandes en direct, vos réservations et vos préférences sans quitter le site.',
    registerSubtitle: 'Enregistrez vos coordonnées une fois pour suivre tout votre historique.',
    tabLogin: 'Se connecter',
    tabRegister: 'Créer un compte',
    fullName: 'Nom complet',
    email: 'Adresse e-mail',
    phone: 'Téléphone',
    defaultAddress: 'Adresse de livraison habituelle (optionnel)',
    password: 'Mot de passe',
    confirmPassword: 'Confirmer le mot de passe',
    submitLogin: 'Se connecter',
    submitRegister: 'Créer mon compte',
    loading: 'Chargement…',
    stayOnSiteNote: 'Vous restez sur la page en cours après connexion.',
    noAccount: 'Pas encore de compte ?',
    haveAccount: 'Déjà inscrit ?',
    switchToRegister: 'Créer un compte',
    switchToLogin: 'Se connecter',
    errorGeneric: 'Une erreur est survenue. Veuillez réessayer.',
  },
  profile: {
    drawerTitle: 'Espace client',
    memberSince: 'Membre depuis',
    tabOrders: 'Commandes',
    tabReservations: 'Réservations',
    tabSettings: 'Profil & Langue',
    activeOrders: 'En cours',
    pastOrders: 'Historique',
    noOrders: 'Aucune commande enregistrée pour le moment.',
    noOrdersCta: 'Passer une commande',
    noReservations: 'Aucune réservation enregistrée pour le moment.',
    noReservationsCta: 'Réserver une table',
    partyOf: 'pers.',
    receiptLabel: 'Reçu',
    refusedLabel: 'Motif du refus',
    cancelledLabel: 'Motif d’annulation',
    managerNote: 'Note du restaurant',
    assignedWaiter: 'Serveur assigné',
    allWaitersLabel: 'Équipe de salle',
    validatedBy: 'Validée par',
    confirmedBannerTitle: 'Réservation confirmée',
    refusedBannerTitle: 'Réservation refusée',
    viewBookings: 'Voir mes réservations',
    editProfileTitle: 'Informations personnelles',
    fullName: 'Nom complet',
    phone: 'Téléphone',
    emailReadonly: 'Adresse e-mail',
    defaultAddress: 'Adresse de livraison par défaut',
    languageTitle: 'Langue du site',
    languageDesc: 'Appliquée immédiatement sur l’ensemble du site.',
    french: 'Français',
    english: 'English',
    passwordSectionTitle: 'Changer le mot de passe (optionnel)',
    currentPassword: 'Mot de passe actuel',
    newPassword: 'Nouveau mot de passe',
    confirmNewPassword: 'Confirmer le nouveau mot de passe',
    saveChanges: 'Enregistrer les modifications',
    saving: 'Enregistrement…',
    savedSuccess: 'Votre profil a été mis à jour.',
    logout: 'Se déconnecter',
    close: 'Fermer',
    refresh: 'Actualiser',
    orderCount: 'commande(s)',
    reservationCount: 'réservation(s)',
    viewInvoice: 'Voir la facture',
    viewVoucherQr: 'Voir le bon (QR)',
    driverContactTitle: 'Contact livreur',
    driverWaiting: 'En attente d’un livreur',
    driverEnRoute: 'En cours de livraison',
    driverDelivered: 'Livrée',
    callDriver: 'Appeler',
    whatsappDriver: 'WhatsApp',
  },
};

const EN: Translations = {
  nav: {
    home: 'Home',
    story: 'Story',
    menu: 'Menu',
    reservation: 'Reservation',
    events: 'Events',
    gallery: 'Gallery',
    contact: 'Contact',
    order: 'Order',
    admin: 'Staff Portal',
    signIn: 'Sign in',
    myProfile: 'My account',
    discover: 'Discover',
    ordersDelivery: 'Orders & delivery',
    designedBy: 'Designed by CAEX – Cap pour l’Excellence',
    openMenuAria: 'Open navigation menu',
  },
  landing: {
    prevSlide: 'Previous photo',
    nextSlide: 'Next photo',
    tabReservations: 'Reservations',
    tabExperiences: 'Experiences',
    guestsLabel: 'Number of guests',
    dateLabel: 'Booking date',
    timeLabel: 'Preferred time',
    allHours: 'Any time',
    reserveBtn: 'Book',
    welcome: 'Welcome!',
    hoursInfoBtn: 'Opening hours & info — Jemi’s Cuisine',
    teppanyakiLabel: 'Teppanyaki Services:',
    teppanyakiHours: '1st seating: 1:00 PM – 2:30 PM · 2nd seating: 7:00 PM – 8:30 PM · 3rd seating: 9:30 PM – 11:00 PM.',
    publishedHoursLabel: 'Published hours (to be confirmed):',
    publishedHoursValue: 'Mon–Thu: 1:00 PM – 11:55 PM · Fri: 1:00 PM – 12:30 AM · Sat: 1:00 PM – 12:55 AM · Sun: 1:00 PM – 12:30 AM.',
    bookingNote: 'Advance booking is recommended. Every request stays pending until confirmed by the restaurant.',
    fullBookingPage: 'Full booking page',
    contactUs: 'Contact us',
    bookTable: 'Book a table',
    exploreMenu: 'Explore our menu',
    orderOnline: 'Order',
    quickBookingTitle: 'Quick booking',
    date: 'Date',
    time: 'Time',
    guests: 'Guests',
    reserveNow: 'Make a request',
    newsTitle: 'News & house moments',
    newsSubtitle: 'Events, lounge atmosphere and updates from',
    requestEvent: 'Request an event',
    readNews: 'Read story',
    closeNews: 'Close story',
    signatureEyebrow: 'Asian & Fusion Specialties',
    signatureTitle: 'House Selection',
    signatureSubtitle: 'Sushi, Japanese cuisine, vegetarian dishes and lounge cocktails. Individual prices are updated by management once confirmed.',
    mistSubtitle: 'Culinary craft · Lounge setting · Warm hospitality',
    galleryEyebrow: 'Gallery & Atmosphere',
    galleryTitle: 'A glimpse inside',
    openGallery: 'Open gallery',
    googleRatingNote: 'Public Google rating noted during the initial review (to be refreshed).',
    appreciatedPoints: 'Highlights from public guest feedback',
    pointFood: '· Food quality and presentation',
    pointWelcome: '· Friendly staff welcome',
    pointService: '· Attentive service',
    pointDecor: '· Decor and music atmosphere',
    reviewsEyebrow: 'Guest Reviews',
    reviewsTitle: 'Reviews',
    reviewsIntro: 'Share your experience with or without your name. Every review is published after management approval.',
    noReviewsTitle: 'No published reviews yet',
    noReviews: 'Be the first guest to leave a review. It will appear here once approved by the manager.',
    anonymousGuest: 'Anonymous guest',
    leaveReview: 'Leave a review',
    leaveReviewSub: 'No account required. You may choose to stay anonymous.',
    yourRating: 'Your rating',
    stayAnonymous: 'Post anonymously',
    yourName: 'Your name',
    yourNamePlaceholder: 'e.g. Sarah M.',
    yourComment: 'Your review',
    yourCommentPlaceholder: 'Share your thoughts on the food, welcome or ambiance...',
    sendingReview: 'Sending...',
    sendReview: 'Submit review',
    viewAllMenu: 'View full menu',
    reviewSuccessMsg: 'Thank you! Your review has been sent and will be published once approved by management.',
    reviewErrorMsg: 'Unable to submit your review.',
  },
  menu: {
    eyebrow: 'Digital Menu',
    title: 'Our menu',
    subtitle: 'Sushi, woks, teppanyaki grill and vegetarian creations prepared fresh to order.',
    pendingPricesNoticeBefore: 'Individual prices marked “',
    pendingPricesTag: 'Price to confirm',
    pendingPricesNoticeAfter: '” are awaiting official confirmation from management. They can be updated at any time from the staff portal.',
    searchPlaceholder: 'Search a dish, sushi, cocktail…',
    availableOnly: 'Available only',
    all: 'All',
    allCategories: 'All categories',
    available: 'Available',
    unavailable: 'Sold out',
    emptyState: 'No dishes match your search.',
    orderCta: 'Order online',
    prepMin: 'min',
  },
  order: {
    eyebrow: 'Online Ordering',
    title: 'Order',
    subtitle: 'Dine-in, takeaway or delivery across Gombe and Kinshasa.',
    loadingMenu: 'Loading menu…',
    menuUnavailable: 'Menu unavailable',
    retry: 'Retry',
    serviceModeLabel: 'Order mode',
    dineIn: 'Dine-in',
    dineInHint: 'Table service · Choose your table number.',
    takeaway: 'Takeaway',
    takeawayHint: 'Counter pickup · Name and phone required.',
    delivery: 'Delivery',
    deliveryHint: 'Delivered to you · Name, phone and address or GPS link required.',
    selectTable: 'Select a table',
    tableNumber: 'Table number',
    customerName: 'Full name *',
    customerNamePlaceholder: 'Your name',
    customerPhone: 'Phone number *',
    customerEmail: 'Email (for your order history)',
    customerEmailOptional: 'Email (optional)',
    addressOptional: 'Address (optional)',
    addressPlaceholder: 'District, street, number, landmark',
    deliveryLocationLabel: 'Delivery location *',
    deliveryAddress: 'Delivery address *',
    modeAddress: 'Address',
    modeGps: 'Link / GPS',
    gpsPlaceholder: 'https://maps.google.com/... or GPS location link',
    useMyGps: 'Use my GPS location',
    locating: 'Locating…',
    verifyOnMaps: 'Verify location on Google Maps',
    paymentMethod: 'Preferred payment method',
    cash: 'Cash',
    mobileMoney: 'Mobile Money',
    mobileMoneyHint: 'No automatic charge occurs here. You pay via M-Pesa, Airtel Money, Orange Money or Afrimoney and the cashier verifies your reference manually.',
    cashPickup: 'Cash at pickup',
    cashDelivery: 'Cash on delivery',
    cashCounter: 'Cash at counter',
    mobilePickup: 'Mobile Money (checked at pickup)',
    mobileCounter: 'Mobile Money (checked at counter)',
    noteTakeaway: 'Pickup note (optional)',
    noteDelivery: 'Delivery instructions (optional)',
    noteDineIn: 'Note for your waiter (optional)',
    placeholderTakeaway: 'e.g. Include cutlery, pickup in 30 min',
    placeholderDelivery: 'e.g. Call on arrival, grey gate',
    placeholderDineIn: 'e.g. Serve drinks immediately',
    itemNotePlaceholder: 'Note (e.g. no spice, sauce on the side)',
    allLabel: 'All',
    pendingPrice: 'To confirm',
    notes: 'Kitchen notes',
    notesPlaceholder: 'Allergies, spice level, cooking…',
    cartTitle: 'Your cart',
    yourOrder: 'Your order',
    viewCart: 'View my cart',
    closeCart: 'Close cart',
    cartEmpty: 'Your cart is currently empty.',
    add: 'Add',
    total: 'Total',
    estimatedTotal: 'Estimated total (confirmed by server)',
    submitOrder: 'Place order',
    signInToOrder: 'Sign in to place order',
    submitting: 'Sending…',
    waiterValidationHint: 'Your order is first validated by a waiter before being sent to the kitchen.',
    trackTitle: 'Live order tracking',
    trackSubtitle: 'Follow your order live from waiter approval to kitchen and cashier.',
    trackButton: 'Track',
    orderLabel: 'Order',
    orderCodeLabel: 'Reference',
    newOrder: 'New order',
    loginHint: 'Sign-in is required at the final step to place any order (dine-in, takeaway or delivery).',
    loginRequiredReason: 'Please sign in or create an account to finalize your order (dine-in, takeaway or delivery). Your cart is saved.',
    loginNow: 'Sign in',
    signedInAs: 'Order linked to',
    viewHistory: 'View my history',
    refusalReason: 'Refusal reason',
    cancelReason: 'Cancellation reason',
    refusedTitle: 'Order refused:',
    refusedFallback: 'Please speak to a waiter.',
    cancelledTitle: 'Order cancelled:',
    cancelledFallback: 'Cancelled at cashier.',
    receipt: 'Receipt',
    stepWaiter: 'Waiter check',
    stepKitchen: 'In kitchen',
    stepReady: 'Ready',
    stepServed: 'Served',
    stepPickedUp: 'Picked up',
    stepDelivering: 'Delivering',
    stepPaid: 'Paid',
    msgPendingWaiter: 'A team member will confirm your order before sending it to the kitchen.',
    msgInKitchen: 'Approved and currently being prepared in the kitchen.',
    msgReadyTakeaway: 'Your takeaway order is ready at the counter.',
    msgReadyDelivery: 'Your order is ready for dispatch.',
    msgReadyDineIn: 'Your order is ready and will arrive shortly.',
    msgServedTakeaway: 'Order handed over. Enjoy your meal!',
    msgServedDelivery: 'Order is out for delivery.',
    msgServedDineIn: 'Enjoy your meal! Pay at the counter or with your waiter.',
    msgPaid: 'Paid · Receipt',
    msgOther: 'Thank you for your understanding.',
    continueToTable: 'Continue — Choose my table',
    chooseTableTitle: 'Which table are you at?',
    chooseTableSubtitle: 'Select your table name or number below, then confirm your order.',
    selectedTableLabel: 'Selected table',
    backToCart: 'Back to cart',
    confirmAndSendOrder: 'Confirm table & place order',
    tableRequiredError: 'Please select your table to confirm your dine-in order.',
    tableBannerStep: 'Step 2 / 2 · Choose your table',
    tableBannerClose: 'Close table selection',
    waitingItemLabel: 'Something while you wait? (optional)',
    waitingItemNone: '— None (go straight to dishes)',
    waitingItemHint: 'Your selected item will be served promptly and added to your invoice.',
    waitingItemNote: 'Serve while waiting',
    waitingItemIncluded: 'Included on invoice',
    driverContactTitle: 'Delivery driver contact',
    driverWaiting: 'Waiting for a driver to pick up your order.',
    driverEnRoute: 'Your driver is on the way with your order.',
    driverDelivered: 'Order delivered. Enjoy your meal!',
    driverCall: 'Call',
    driverWhatsapp: 'WhatsApp',
    driverPhonePending: 'Driver phone number will appear once assigned.',
    driverKeepPhoneNote: 'Please keep your phone reachable to coordinate delivery.',
    viewInvoice: 'View invoice',
  },
  reservation: {
    eyebrow: 'Table & Lounge',
    title: 'Book a table',
    pageSubtitle: 'Fill out this form to send your request to the restaurant. No reservation is confirmed until approved by our team.',
    subtitle: 'Your request appears immediately for the manager and waitstaff.',
    practicalInfo: 'Practical information',
    hoursCheckNote: 'Published hours should be verified directly with management.',
    teppanyakiServices: 'Teppanyaki Services',
    service1: 'First seating',
    service2: 'Second seating',
    service3: 'Third seating',
    teppanyakiNote: 'Advance booking is recommended for Teppanyaki sessions (full menu at $80 / person).',
    name: 'Full name *',
    namePlaceholder: 'Your name',
    phone: 'Phone number *',
    email: 'Email address (optional)',
    date: 'Date',
    time: 'Time',
    partySize: 'Guests',
    zone: 'Preferred area',
    notes: 'Special requests (optional)',
    notesPlaceholder: 'Allergies, corner table, special occasion…',
    manualValidationNote: 'Manually approved by the restaurant · No automatic confirmation',
    submit: 'Send request',
    signInToReserve: 'Sign in to book',
    submitting: 'Sending…',
    loginRequiredReason: 'Please sign in or create an account to confirm your table booking. Your details are saved.',
    successTitle: 'Request pending approval',
    successPrefix: 'Your request',
    successFor: 'for',
    personOne: 'guest',
    personMany: 'guests',
    successOn: 'on',
    successAt: 'at',
    successSentTo: 'has been sent to',
    importantLabel: 'Important:',
    importantBody1: 'a booking is only confirmed once approved by the restaurant via phone at',
    importantBody2: 'For urgent requests, please call directly at',
    newRequest: 'New request',
    referenceLabel: 'Reference',
    close: 'Close',
    cancel: 'Cancel',
    errNamePhone: 'Please provide your full name and phone number.',
    paymentChoiceLabel: 'Preferred payment option',
    payExpress: 'Express payment (on-site)',
    payExpressDesc: 'A payment voucher with QR code and unique ID will be generated once confirmed.',
    payOnline: 'Online payment',
    payOnlineDesc: 'A reservation confirmation voucher with QR code will be generated once approved.',
    payMobileMoney: 'Mobile Money',
    payMobileMoneyDesc: 'M-Pesa, Airtel, Orange or Afrimoney — confirmation voucher with QR code once approved.',
    voucherNoticeExpress: 'Payment voucher with QR code issued upon manager approval.',
    voucherNoticeConfirmed: 'Confirmation voucher with QR code issued upon manager approval.',
    viewVoucherQr: 'View voucher (QR)',
    voucherPaymentTitle: 'Payment voucher',
    voucherConfirmTitle: 'Reservation confirmation voucher',
    voucherCodeLabel: 'Unique ID',
    voucherPrint: 'Print voucher',
  },
  history: {
    eyebrow: 'Story & Identity',
    title: 'Our story',
    intro1: 'is located at',
    intro2: 'The venue offers an Asian and fusion dining experience paired with a restaurant-lounge atmosphere, known for its Japanese cuisine, sushi, vegetarian dishes, drinks and cocktails.',
    officialNote: 'The complete brand story, origin and team presentation will appear here once provided by management.',
    exploreMenu: 'Explore our menu',
    bookTable: 'Book a table',
    pillarsTitle: 'The three pillars of our identity',
    pillar1Title: 'Culinary craft',
    pillar1Text: 'An Asian and fusion menu highlighting sushi, Japanese specialties, vegetarian dishes and carefully crafted cocktails.',
    pillar2Title: 'Setting & ambiance',
    pillar2Text: 'A restaurant-lounge in the heart of Gombe with refined decor, warm hospitality and curated music.',
    pillar3Title: 'Conviviality',
    pillar3Text: 'A gathering place suited for intimate dinners as well as groups, birthdays and private celebrations.',
  },
  events: {
    eyebrow: 'Requests & Groups',
    title: 'Events',
    subtitle: 'Submit an inquiry for your event. No pricing or availability is confirmed until management responds.',
    types: [
      {
        title: 'Birthdays',
        text: 'Celebrate in a warm, stylish setting. Options and packages are confirmed directly with management.',
      },
      {
        title: 'Group dinners',
        text: 'Tables suited for gatherings with friends, family or business dinners in Gombe.',
      },
      {
        title: 'Private gatherings',
        text: 'Inquiries for reserved moments depending on lounge space availability.',
      },
      {
        title: 'Special evenings',
        text: 'Check with management for confirmed programming and event offerings.',
      },
    ],
    formTitle: 'Event inquiry',
    formText: 'Indicate the event type, preferred date and estimated guest count. Your request is logged so management can reply promptly.',
  },
  gallery: {
    eyebrow: 'Photos & Atmosphere',
    title: 'Gallery',
    subtitle: 'Official photos of the dining room, Teppanyaki shows, sushi, dim sum, signature cocktails and menus at',
    all: 'All',
    closeImage: 'Close image',
  },
  contact: {
    eyebrow: 'Gombe · Kinshasa',
    title: 'Contact',
    subtitle: 'Find all published contact details, indicative opening hours and our direct inquiry form.',
    addressLabel: 'Full address',
    phonesLabel: 'Phone numbers',
    emailLabel: 'Email',
    whatsappBtn: 'Chat on WhatsApp',
    hoursTitle: 'Published hours (to be confirmed)',
    sendMessageTitle: 'Send a message',
    mapTitle: 'Location · Galerie La Fontaine, Gombe',
  },
  inquiry: {
    sentTitle: 'Request sent',
    refLabel: 'Reference',
    sentBody: 'Your message has been logged and our team will reach out to',
    sendAnother: 'Send another message',
    fullName: 'Full name *',
    phone: 'Phone *',
    email: 'Email address',
    eventType: 'Event type',
    preferredDate: 'Preferred date',
    guests: 'Estimated guests',
    message: 'Message *',
    placeholderEvent: 'Describe your expectations, preferred times and special requests…',
    placeholderContact: 'How can we help you?',
    sending: 'Sending…',
    submit: 'Send request',
  },
  auth: {
    loginTitle: 'Customer sign in',
    registerTitle: 'Create customer account',
    loginSubtitle: 'Track live orders, view past history, reservations and preferences without leaving the site.',
    registerSubtitle: 'Save your details once to access your full order and booking history.',
    tabLogin: 'Sign in',
    tabRegister: 'Create account',
    fullName: 'Full name',
    email: 'Email address',
    phone: 'Phone number',
    defaultAddress: 'Default delivery address (optional)',
    password: 'Password',
    confirmPassword: 'Confirm password',
    submitLogin: 'Sign in',
    submitRegister: 'Create account',
    loading: 'Loading…',
    stayOnSiteNote: 'You stay on this page after signing in.',
    noAccount: 'Don’t have an account?',
    haveAccount: 'Already registered?',
    switchToRegister: 'Create account',
    switchToLogin: 'Sign in',
    errorGeneric: 'Something went wrong. Please try again.',
  },
  profile: {
    drawerTitle: 'My Account',
    memberSince: 'Member since',
    tabOrders: 'Orders',
    tabReservations: 'Bookings',
    tabSettings: 'Profile & Language',
    activeOrders: 'Active',
    pastOrders: 'History',
    noOrders: 'No orders recorded yet.',
    noOrdersCta: 'Place an order',
    noReservations: 'No table bookings recorded yet.',
    noReservationsCta: 'Book a table',
    partyOf: 'guests',
    receiptLabel: 'Receipt',
    refusedLabel: 'Refusal reason',
    cancelledLabel: 'Cancellation reason',
    managerNote: 'Restaurant note',
    assignedWaiter: 'Assigned waiter',
    allWaitersLabel: 'Floor team',
    validatedBy: 'Confirmed by',
    confirmedBannerTitle: 'Booking confirmed',
    refusedBannerTitle: 'Booking declined',
    viewBookings: 'View my bookings',
    editProfileTitle: 'Personal details',
    fullName: 'Full name',
    phone: 'Phone number',
    emailReadonly: 'Email address',
    defaultAddress: 'Default delivery address',
    languageTitle: 'Site language',
    languageDesc: 'Applied immediately across the entire website.',
    french: 'Français',
    english: 'English',
    passwordSectionTitle: 'Change password (optional)',
    currentPassword: 'Current password',
    newPassword: 'New password',
    confirmNewPassword: 'Confirm new password',
    saveChanges: 'Save changes',
    saving: 'Saving…',
    savedSuccess: 'Your profile has been updated.',
    logout: 'Sign out',
    close: 'Close',
    refresh: 'Refresh',
    orderCount: 'order(s)',
    reservationCount: 'booking(s)',
    viewInvoice: 'View invoice',
    viewVoucherQr: 'View voucher (QR)',
    driverContactTitle: 'Driver contact',
    driverWaiting: 'Waiting for a driver',
    driverEnRoute: 'Out for delivery',
    driverDelivered: 'Delivered',
    callDriver: 'Call',
    whatsappDriver: 'WhatsApp',
  },
};

export const DICTIONARY: Record<SiteLanguage, Translations> = {
  fr: FR,
  en: EN,
};

export const ORDER_STATUS_I18N: Record<SiteLanguage, Record<OrderStatus, string>> = {
  fr: {
    en_attente_serveur: 'En attente serveur',
    validee_cuisine: 'En cuisine',
    prete: 'Prête à servir',
    servie: 'Servie',
    payee: 'Payée',
    refusee: 'Refusée',
    annulee: 'Annulée',
  },
  en: {
    en_attente_serveur: 'Awaiting waiter',
    validee_cuisine: 'In kitchen',
    prete: 'Ready to serve',
    servie: 'Served',
    payee: 'Paid',
    refusee: 'Refused',
    annulee: 'Cancelled',
  },
};

export const RESERVATION_STATUS_I18N: Record<SiteLanguage, Record<ReservationStatus, string>> = {
  fr: {
    en_attente: 'En attente',
    confirmee: 'Confirmée',
    annulee: 'Annulée',
  },
  en: {
    en_attente: 'Pending',
    confirmee: 'Confirmed',
    annulee: 'Cancelled',
  },
};
