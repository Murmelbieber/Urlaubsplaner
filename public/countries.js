// Land (ISO 3166-1 alpha-2) -> Währung (ISO 4217). Für neue Orte vorausgefüllt, im Formular änderbar.
const EUR = 'EUR';
export const CURRENCY_BY_COUNTRY = {
  AT: EUR, BE: EUR, HR: EUR, CY: EUR, EE: EUR, FI: EUR, FR: EUR, DE: EUR, GR: EUR, IE: EUR, IT: EUR,
  LV: EUR, LT: EUR, LU: EUR, MT: EUR, NL: EUR, PT: EUR, SK: EUR, SI: EUR, ES: EUR, ME: EUR, XK: EUR,
  AD: EUR, MC: EUR, SM: EUR, VA: EUR,
  CH: 'CHF', LI: 'CHF', GB: 'GBP', SE: 'SEK', NO: 'NOK', DK: 'DKK', IS: 'ISK', PL: 'PLN', CZ: 'CZK',
  HU: 'HUF', RO: 'RON', BG: 'BGN', AL: 'ALL', BA: 'BAM', RS: 'RSD', MK: 'MKD', TR: 'TRY',
  EG: 'EGP', MA: 'MAD', TN: 'TND', AE: 'AED', OM: 'OMR', QA: 'QAR', JO: 'JOD', IL: 'ILS', SA: 'SAR',
  ZA: 'ZAR', KE: 'KES', TZ: 'TZS', NA: 'NAD', MU: 'MUR', SC: 'SCR', CV: 'CVE',
  US: 'USD', CA: 'CAD', MX: 'MXN', CU: 'CUP', DO: 'DOP', CR: 'CRC', BR: 'BRL', AR: 'ARS', PE: 'PEN', CL: 'CLP', CO: 'COP',
  TH: 'THB', VN: 'VND', ID: 'IDR', MY: 'MYR', SG: 'SGD', PH: 'PHP', JP: 'JPY', KR: 'KRW', CN: 'CNY', HK: 'HKD',
  IN: 'INR', LK: 'LKR', MV: 'MVR', NP: 'NPR', AU: 'AUD', NZ: 'NZD',
};

export const CURRENCY_NAMES = {
  CHF: 'Schweizer Franken', EUR: 'Euro', USD: 'US-Dollar', GBP: 'Britisches Pfund', EGP: 'Ägyptisches Pfund',
  TRY: 'Türkische Lira', MAD: 'Marokkanischer Dirham', TND: 'Tunesischer Dinar', AED: 'VAE-Dirham', THB: 'Thailändischer Baht',
  JPY: 'Japanischer Yen', SEK: 'Schwedische Krone', NOK: 'Norwegische Krone', DKK: 'Dänische Krone', ISK: 'Isländische Krone',
  PLN: 'Polnischer Złoty', CZK: 'Tschechische Krone', HUF: 'Forint', CAD: 'Kanadischer Dollar', AUD: 'Australischer Dollar',
  ZAR: 'Rand', MXN: 'Mexikanischer Peso', INR: 'Indische Rupie', IDR: 'Indonesische Rupiah', VND: 'Dong',
};

export const HOME_CURRENCIES = ['CHF', 'EUR'];
