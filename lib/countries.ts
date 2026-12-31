export interface CountryOption {
  iso: string;
  dial: string;
  nameFr: string;
  nameEn: string;
  flag: string;
}

/** Convertit un code ISO-2 (ex. 'CD') en drapeau emoji (ex. '🇨🇩'). */
function isoToFlag(iso: string): string {
  const code = iso.toUpperCase();
  if (code.length !== 2) return '🌐';
  return String.fromCodePoint(
    0x1f1e6 + code.charCodeAt(0) - 65,
    0x1f1e6 + code.charCodeAt(1) - 65
  );
}

const RAW_COUNTRIES: [string, string, string, string][] = [
  ['AF', '+93', 'Afghanistan', 'Afghanistan'],
  ['ZA', '+27', 'Afrique du Sud', 'South Africa'],
  ['AL', '+355', 'Albanie', 'Albania'],
  ['DZ', '+213', 'Algérie', 'Algeria'],
  ['DE', '+49', 'Allemagne', 'Germany'],
  ['AD', '+376', 'Andorre', 'Andorra'],
  ['AO', '+244', 'Angola', 'Angola'],
  ['AI', '+1264', 'Anguilla', 'Anguilla'],
  ['AG', '+1268', 'Antigua-et-Barbuda', 'Antigua and Barbuda'],
  ['SA', '+966', 'Arabie saoudite', 'Saudi Arabia'],
  ['AR', '+54', 'Argentine', 'Argentina'],
  ['AM', '+374', 'Arménie', 'Armenia'],
  ['AW', '+297', 'Aruba', 'Aruba'],
  ['AU', '+61', 'Australie', 'Australia'],
  ['AT', '+43', 'Autriche', 'Austria'],
  ['AZ', '+994', 'Azerbaïdjan', 'Azerbaijan'],
  ['BS', '+1242', 'Bahamas', 'Bahamas'],
  ['BH', '+973', 'Bahreïn', 'Bahrain'],
  ['BD', '+880', 'Bangladesh', 'Bangladesh'],
  ['BB', '+1246', 'Barbade', 'Barbados'],
  ['BE', '+32', 'Belgique', 'Belgium'],
  ['BZ', '+501', 'Belize', 'Belize'],
  ['BJ', '+229', 'Bénin', 'Benin'],
  ['BM', '+1441', 'Bermudes', 'Bermuda'],
  ['BT', '+975', 'Bhoutan', 'Bhutan'],
  ['BY', '+375', 'Biélorussie', 'Belarus'],
  ['BO', '+591', 'Bolivie', 'Bolivia'],
  ['BA', '+387', 'Bosnie-Herzégovine', 'Bosnia and Herzegovina'],
  ['BW', '+267', 'Botswana', 'Botswana'],
  ['BR', '+55', 'Brésil', 'Brazil'],
  ['BN', '+673', 'Brunei', 'Brunei'],
  ['BG', '+359', 'Bulgarie', 'Bulgaria'],
  ['BF', '+226', 'Burkina Faso', 'Burkina Faso'],
  ['BI', '+257', 'Burundi', 'Burundi'],
  ['KH', '+855', 'Cambodge', 'Cambodia'],
  ['CM', '+237', 'Cameroun', 'Cameroon'],
  ['CA', '+1', 'Canada', 'Canada'],
  ['CV', '+238', 'Cap-Vert', 'Cape Verde'],
  ['CL', '+56', 'Chili', 'Chile'],
  ['CN', '+86', 'Chine', 'China'],
  ['CY', '+357', 'Chypre', 'Cyprus'],
  ['CO', '+57', 'Colombie', 'Colombia'],
  ['KM', '+269', 'Comores', 'Comoros'],
  ['CG', '+242', 'Congo-Brazzaville', 'Republic of the Congo'],
  ['CD', '+243', 'Congo (RDC)', 'DR Congo'],
  ['KP', '+850', 'Corée du Nord', 'North Korea'],
  ['KR', '+82', 'Corée du Sud', 'South Korea'],
  ['CR', '+506', 'Costa Rica', 'Costa Rica'],
  ['CI', '+225', 'Côte d’Ivoire', 'Ivory Coast'],
  ['HR', '+385', 'Croatie', 'Croatia'],
  ['CU', '+53', 'Cuba', 'Cuba'],
  ['CW', '+599', 'Curaçao', 'Curaçao'],
  ['DK', '+45', 'Danemark', 'Denmark'],
  ['DJ', '+253', 'Djibouti', 'Djibouti'],
  ['DM', '+1767', 'Dominique', 'Dominica'],
  ['EG', '+20', 'Égypte', 'Egypt'],
  ['AE', '+971', 'Émirats arabes unis', 'United Arab Emirates'],
  ['EC', '+593', 'Équateur', 'Ecuador'],
  ['ER', '+291', 'Érythrée', 'Eritrea'],
  ['ES', '+34', 'Espagne', 'Spain'],
  ['EE', '+372', 'Estonie', 'Estonia'],
  ['SZ', '+268', 'Eswatini', 'Eswatini'],
  ['US', '+1', 'États-Unis', 'United States'],
  ['ET', '+251', 'Éthiopie', 'Ethiopia'],
  ['FJ', '+679', 'Fidji', 'Fiji'],
  ['FI', '+358', 'Finlande', 'Finland'],
  ['FR', '+33', 'France', 'France'],
  ['GA', '+241', 'Gabon', 'Gabon'],
  ['GM', '+220', 'Gambie', 'Gambia'],
  ['GE', '+995', 'Géorgie', 'Georgia'],
  ['GH', '+233', 'Ghana', 'Ghana'],
  ['GI', '+350', 'Gibraltar', 'Gibraltar'],
  ['GR', '+30', 'Grèce', 'Greece'],
  ['GD', '+1473', 'Grenade', 'Grenada'],
  ['GL', '+299', 'Groenland', 'Greenland'],
  ['GP', '+590', 'Guadeloupe', 'Guadeloupe'],
  ['GU', '+1671', 'Guam', 'Guam'],
  ['GT', '+502', 'Guatemala', 'Guatemala'],
  ['GG', '+44', 'Guernesey', 'Guernsey'],
  ['GN', '+224', 'Guinée', 'Guinea'],
  ['GQ', '+240', 'Guinée équatoriale', 'Equatorial Guinea'],
  ['GW', '+245', 'Guinée-Bissau', 'Guinea-Bissau'],
  ['GY', '+592', 'Guyana', 'Guyana'],
  ['GF', '+594', 'Guyane française', 'French Guiana'],
  ['HT', '+509', 'Haïti', 'Haiti'],
  ['HN', '+504', 'Honduras', 'Honduras'],
  ['HK', '+852', 'Hong Kong', 'Hong Kong'],
  ['HU', '+36', 'Hongrie', 'Hungary'],
  ['IM', '+44', 'Île de Man', 'Isle of Man'],
  ['KY', '+1345', 'Îles Caïmans', 'Cayman Islands'],
  ['CK', '+682', 'Îles Cook', 'Cook Islands'],
  ['FO', '+298', 'Îles Féroé', 'Faroe Islands'],
  ['FK', '+500', 'Îles Malouines', 'Falkland Islands'],
  ['MP', '+1670', 'Îles Mariannes du Nord', 'Northern Mariana Islands'],
  ['MH', '+692', 'Îles Marshall', 'Marshall Islands'],
  ['SB', '+677', 'Îles Salomon', 'Solomon Islands'],
  ['TC', '+1649', 'Îles Turques-et-Caïques', 'Turks and Caicos Islands'],
  ['VG', '+1284', 'Îles Vierges britanniques', 'British Virgin Islands'],
  ['VI', '+1340', 'Îles Vierges américaines', 'U.S. Virgin Islands'],
  ['IN', '+91', 'Inde', 'India'],
  ['ID', '+62', 'Indonésie', 'Indonesia'],
  ['IQ', '+964', 'Irak', 'Iraq'],
  ['IR', '+98', 'Iran', 'Iran'],
  ['IE', '+353', 'Irlande', 'Ireland'],
  ['IS', '+354', 'Islande', 'Iceland'],
  ['IL', '+972', 'Israël', 'Israel'],
  ['IT', '+39', 'Italie', 'Italy'],
  ['JM', '+1876', 'Jamaïque', 'Jamaica'],
  ['JP', '+81', 'Japon', 'Japan'],
  ['JE', '+44', 'Jersey', 'Jersey'],
  ['JO', '+962', 'Jordanie', 'Jordan'],
  ['KZ', '+7', 'Kazakhstan', 'Kazakhstan'],
  ['KE', '+254', 'Kenya', 'Kenya'],
  ['KG', '+996', 'Kirghizistan', 'Kyrgyzstan'],
  ['KI', '+686', 'Kiribati', 'Kiribati'],
  ['XK', '+383', 'Kosovo', 'Kosovo'],
  ['KW', '+965', 'Koweït', 'Kuwait'],
  ['LA', '+856', 'Laos', 'Laos'],
  ['LS', '+266', 'Lesotho', 'Lesotho'],
  ['LV', '+371', 'Lettonie', 'Latvia'],
  ['LB', '+961', 'Liban', 'Lebanon'],
  ['LR', '+231', 'Liberia', 'Liberia'],
  ['LY', '+218', 'Libye', 'Libya'],
  ['LI', '+423', 'Liechtenstein', 'Liechtenstein'],
  ['LT', '+370', 'Lituanie', 'Lithuania'],
  ['LU', '+352', 'Luxembourg', 'Luxembourg'],
  ['MO', '+853', 'Macao', 'Macau'],
  ['MK', '+389', 'Macédoine du Nord', 'North Macedonia'],
  ['MG', '+261', 'Madagascar', 'Madagascar'],
  ['MY', '+60', 'Malaisie', 'Malaysia'],
  ['MW', '+265', 'Malawi', 'Malawi'],
  ['MV', '+960', 'Maldives', 'Maldives'],
  ['ML', '+223', 'Mali', 'Mali'],
  ['MT', '+356', 'Malte', 'Malta'],
  ['MA', '+212', 'Maroc', 'Morocco'],
  ['MQ', '+596', 'Martinique', 'Martinique'],
  ['MU', '+230', 'Maurice', 'Mauritius'],
  ['MR', '+222', 'Mauritanie', 'Mauritania'],
  ['YT', '+262', 'Mayotte', 'Mayotte'],
  ['MX', '+52', 'Mexique', 'Mexico'],
  ['FM', '+691', 'Micronésie', 'Micronesia'],
  ['MD', '+373', 'Moldavie', 'Moldova'],
  ['MC', '+377', 'Monaco', 'Monaco'],
  ['MN', '+976', 'Mongolie', 'Mongolia'],
  ['ME', '+382', 'Monténégro', 'Montenegro'],
  ['MS', '+1664', 'Montserrat', 'Montserrat'],
  ['MZ', '+258', 'Mozambique', 'Mozambique'],
  ['MM', '+95', 'Myanmar', 'Myanmar'],
  ['NA', '+264', 'Namibie', 'Namibia'],
  ['NR', '+674', 'Nauru', 'Nauru'],
  ['NP', '+977', 'Népal', 'Nepal'],
  ['NI', '+505', 'Nicaragua', 'Nicaragua'],
  ['NE', '+227', 'Niger', 'Niger'],
  ['NG', '+234', 'Nigeria', 'Nigeria'],
  ['NU', '+683', 'Niue', 'Niue'],
  ['NO', '+47', 'Norvège', 'Norway'],
  ['NC', '+687', 'Nouvelle-Calédonie', 'New Caledonia'],
  ['NZ', '+64', 'Nouvelle-Zélande', 'New Zealand'],
  ['OM', '+968', 'Oman', 'Oman'],
  ['UG', '+256', 'Ouganda', 'Uganda'],
  ['UZ', '+998', 'Ouzbékistan', 'Uzbekistan'],
  ['PK', '+92', 'Pakistan', 'Pakistan'],
  ['PW', '+680', 'Palaos', 'Palau'],
  ['PS', '+970', 'Palestine', 'Palestine'],
  ['PA', '+507', 'Panama', 'Panama'],
  ['PG', '+675', 'Papouasie-Nouvelle-Guinée', 'Papua New Guinea'],
  ['PY', '+595', 'Paraguay', 'Paraguay'],
  ['NL', '+31', 'Pays-Bas', 'Netherlands'],
  ['PE', '+51', 'Pérou', 'Peru'],
  ['PH', '+63', 'Philippines', 'Philippines'],
  ['PL', '+48', 'Pologne', 'Poland'],
  ['PF', '+689', 'Polynésie française', 'French Polynesia'],
  ['PR', '+1787', 'Porto Rico', 'Puerto Rico'],
  ['PT', '+351', 'Portugal', 'Portugal'],
  ['QA', '+974', 'Qatar', 'Qatar'],
  ['CF', '+236', 'République centrafricaine', 'Central African Republic'],
  ['DO', '+1809', 'République dominicaine', 'Dominican Republic'],
  ['CZ', '+420', 'République tchèque', 'Czech Republic'],
  ['RE', '+262', 'La Réunion', 'Réunion'],
  ['RO', '+40', 'Roumanie', 'Romania'],
  ['GB', '+44', 'Royaume-Uni', 'United Kingdom'],
  ['RU', '+7', 'Russie', 'Russia'],
  ['RW', '+250', 'Rwanda', 'Rwanda'],
  ['KN', '+1869', 'Saint-Christophe-et-Niévès', 'Saint Kitts and Nevis'],
  ['SM', '+378', 'Saint-Marin', 'San Marino'],
  ['PM', '+508', 'Saint-Pierre-et-Miquelon', 'Saint Pierre and Miquelon'],
  ['VC', '+1784', 'Saint-Vincent-et-les-Grenadines', 'Saint Vincent and the Grenadines'],
  ['SH', '+290', 'Sainte-Hélène', 'Saint Helena'],
  ['LC', '+1758', 'Sainte-Lucie', 'Saint Lucia'],
  ['SV', '+503', 'Salvador', 'El Salvador'],
  ['WS', '+685', 'Samoa', 'Samoa'],
  ['AS', '+1684', 'Samoa américaines', 'American Samoa'],
  ['ST', '+239', 'Sao Tomé-et-Principe', 'São Tomé and Príncipe'],
  ['SN', '+221', 'Sénégal', 'Senegal'],
  ['RS', '+381', 'Serbie', 'Serbia'],
  ['SC', '+248', 'Seychelles', 'Seychelles'],
  ['SL', '+232', 'Sierra Leone', 'Sierra Leone'],
  ['SG', '+65', 'Singapour', 'Singapore'],
  ['SX', '+1721', 'Saint-Martin', 'Sint Maarten'],
  ['SK', '+421', 'Slovaquie', 'Slovakia'],
  ['SI', '+386', 'Slovénie', 'Slovenia'],
  ['SO', '+252', 'Somalie', 'Somalia'],
  ['SD', '+249', 'Soudan', 'Sudan'],
  ['SS', '+211', 'Soudan du Sud', 'South Sudan'],
  ['LK', '+94', 'Sri Lanka', 'Sri Lanka'],
  ['SE', '+46', 'Suède', 'Sweden'],
  ['CH', '+41', 'Suisse', 'Switzerland'],
  ['SR', '+597', 'Suriname', 'Suriname'],
  ['SY', '+963', 'Syrie', 'Syria'],
  ['TJ', '+992', 'Tadjikistan', 'Tajikistan'],
  ['TW', '+886', 'Taïwan', 'Taiwan'],
  ['TZ', '+255', 'Tanzanie', 'Tanzania'],
  ['TD', '+235', 'Tchad', 'Chad'],
  ['TH', '+66', 'Thaïlande', 'Thailand'],
  ['TL', '+670', 'Timor oriental', 'Timor-Leste'],
  ['TG', '+228', 'Togo', 'Togo'],
  ['TO', '+676', 'Tonga', 'Tonga'],
  ['TT', '+1868', 'Trinité-et-Tobago', 'Trinidad and Tobago'],
  ['TN', '+216', 'Tunisie', 'Tunisia'],
  ['TM', '+993', 'Turkménistan', 'Turkmenistan'],
  ['TR', '+90', 'Turquie', 'Turkey'],
  ['TV', '+688', 'Tuvalu', 'Tuvalu'],
  ['UA', '+380', 'Ukraine', 'Ukraine'],
  ['UY', '+598', 'Uruguay', 'Uruguay'],
  ['VU', '+678', 'Vanuatu', 'Vanuatu'],
  ['VA', '+379', 'Vatican', 'Vatican City'],
  ['VE', '+58', 'Venezuela', 'Venezuela'],
  ['VN', '+84', 'Viêt Nam', 'Vietnam'],
  ['WF', '+681', 'Wallis-et-Futuna', 'Wallis and Futuna'],
  ['YE', '+967', 'Yémen', 'Yemen'],
  ['ZM', '+260', 'Zambie', 'Zambia'],
  ['ZW', '+263', 'Zimbabwe', 'Zimbabwe'],
];

export const WORLD_COUNTRIES: CountryOption[] = RAW_COUNTRIES.map(
  ([iso, dial, nameFr, nameEn]) => ({
    iso,
    dial,
    nameFr,
    nameEn,
    flag: isoToFlag(iso),
  })
);

/** Ordre de priorité par défaut pour les indicatifs partagés (+1, +44, +7, +262) */
const PREFERRED_BY_DIAL: Record<string, string> = {
  '+1': 'US',
  '+44': 'GB',
  '+7': 'RU',
  '+262': 'RE',
  '+243': 'CD',
};

const COUNTRIES_BY_DIAL_LENGTH = WORLD_COUNTRIES.slice().sort((a, b) => {
  if (b.dial.length !== a.dial.length) return b.dial.length - a.dial.length;
  const pa = PREFERRED_BY_DIAL[a.dial] === a.iso ? 0 : 1;
  const pb = PREFERRED_BY_DIAL[b.dial] === b.iso ? 0 : 1;
  return pa - pb;
});

export const DEFAULT_COUNTRY_ISO = 'CD';

export function findCountryByIso(iso: string): CountryOption {
  const upper = iso.toUpperCase();
  return (
    WORLD_COUNTRIES.find((c) => c.iso === upper) ||
    WORLD_COUNTRIES.find((c) => c.iso === DEFAULT_COUNTRY_ISO) ||
    WORLD_COUNTRIES[0]
  );
}

/**
 * Extrait le pays (indicatif le plus long correspondant) et le numéro local
 * à partir d'une chaîne brute comme "+243 81 240 1180".
 */
export function parsePhoneValue(
  raw: string | null | undefined,
  fallbackIso: string = DEFAULT_COUNTRY_ISO
): { country: CountryOption; local: string } {
  const trimmed = (raw || '').trim();
  const fallback = findCountryByIso(fallbackIso);
  if (!trimmed) {
    return { country: fallback, local: '' };
  }

  const normalized = trimmed.startsWith('00') ? `+${trimmed.slice(2)}` : trimmed;
  if (normalized.startsWith('+')) {
    const compact = normalized.replace(/[^\d+]/g, '');
    const match = COUNTRIES_BY_DIAL_LENGTH.find((c) => compact.startsWith(c.dial));
    if (match) {
      // Conserver le formatage local après l'indicatif
      const dialDigits = match.dial.slice(1);
      const regex = new RegExp(`^\\+?\\s*${dialDigits}[\\s-]*`);
      const local = normalized.replace(regex, '').trim();
      return { country: match, local };
    }
  }

  return { country: fallback, local: trimmed };
}

export function composePhoneValue(dial: string, local: string): string {
  const cleanLocal = local.trim();
  if (!cleanLocal) return '';
  if (cleanLocal.startsWith('+')) return cleanLocal;
  return `${dial} ${cleanLocal}`;
}
