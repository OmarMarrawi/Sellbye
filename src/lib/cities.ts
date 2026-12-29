/**
 * Global country + city registry for Sellbye.
 *
 * Structure: regions -> countries -> cities. The Middle East comes first
 * (core audience), then the rest of the world alphabetically by region.
 * Flags are derived from the ISO 3166-1 alpha-2 country code.
 */

export type RegionId =
  | "middle_east"
  | "europe"
  | "americas"
  | "asia_pacific"
  | "africa";

export interface RegionInfo {
  id: RegionId;
  /** i18n key for the region label. */
  labelKey: string;
  flag: string;
}

export interface CountryEntry {
  name: string;
  code: string;
  /** Display currency for prices created in this country. */
  currency: "EUR" | "USD" | "GBP" | "SYP";
  region: RegionId;
  cities: string[];
}

export interface CityEntry {
  city: string;
  country: string;
  code: string;
  currency: "EUR" | "USD" | "GBP" | "SYP";
}

export const REGIONS: RegionInfo[] = [
  { id: "middle_east", labelKey: "region.middleEast", flag: "🕌" },
  { id: "europe", labelKey: "region.europe", flag: "🏰" },
  { id: "americas", labelKey: "region.americas", flag: "🗽" },
  { id: "asia_pacific", labelKey: "region.asiaPacific", flag: "🏯" },
  { id: "africa", labelKey: "region.africa", flag: "🌍" },
];

export const COUNTRIES_DATA: CountryEntry[] = [
  /* ----------------------------- Middle East ----------------------------- */
  {
    name: "Syria", code: "SY", currency: "SYP", region: "middle_east",
    cities: [
      "Damascus", "Aleppo", "Homs", "Latakia", "Hama", "Tartus",
      "Deir ez-Zor", "Daraa", "Idlib", "As-Suwayda", "Al-Hasakah",
      "Ar-Raqqah", "Qamishli", "As-Safirah", "Manbij", "Jableh", "Baniyas",
      "Damascus Countryside", "Tadmur", "Al-Bukamal", "Al-Mayadin",
      "Azaz", "Afrin", "Al-Bab", "Tall Abyad", "Ras al-Ayn", "Nawa",
      "Izra", "Al-Qusayr", "Al-Qardahah", "Masyaf", "Al-Salamiyah",
      "Ariha", "Jisr al-Shughur", "Maarrat al-Nu'man", "Al-Tall",
      "Douma", "Darayya", "Yabroud", "Al-Qutayfah", "Al-Nabk", "Zabadani",
      "Al-Malikiyah", "Amuda", "Al-Qahtaniyah", "Ash-Shaddadah",
      "Al-Hawl", "Kobani", "Tell Rifaat", "Al-Haffah",
      "Safita", "Al-Shaykh Badr", "Duraykish", "Al-Qadmous", "Shahba",
      "Al-Mazraa", "Bosra", "Al-Sanamayn", "Al-Muzayrib", "Tafas",
      "Al-Salt", "Al-Hamidiyah",
    ],
  },
  {
    name: "Lebanon", code: "LB", currency: "USD", region: "middle_east",
    cities: ["Beirut", "Tripoli", "Sidon", "Zahle"],
  },
  {
    name: "Jordan", code: "JO", currency: "USD", region: "middle_east",
    cities: ["Amman", "Zarqa", "Irbid", "Aqaba"],
  },
  {
    name: "Iraq", code: "IQ", currency: "USD", region: "middle_east",
    cities: ["Baghdad", "Basra", "Mosul", "Erbil", "Najaf"],
  },
  {
    name: "Palestine", code: "PS", currency: "USD", region: "middle_east",
    cities: ["Ramallah", "Gaza", "Hebron", "Bethlehem", "Nablus"],
  },
  {
    name: "Egypt", code: "EG", currency: "USD", region: "middle_east",
    cities: ["Cairo", "Alexandria", "Giza", "Port Said", "Luxor"],
  },
  {
    name: "Turkey", code: "TR", currency: "USD", region: "middle_east",
    cities: ["Istanbul", "Ankara", "Izmir", "Antalya", "Bursa", "Gaziantep"],
  },
  {
    name: "United Arab Emirates", code: "AE", currency: "USD", region: "middle_east",
    cities: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"],
  },
  {
    name: "Saudi Arabia", code: "SA", currency: "USD", region: "middle_east",
    cities: ["Riyadh", "Jeddah", "Mecca", "Medina", "Dammam"],
  },
  {
    name: "Qatar", code: "QA", currency: "USD", region: "middle_east",
    cities: ["Doha", "Al Rayyan"],
  },
  {
    name: "Kuwait", code: "KW", currency: "USD", region: "middle_east",
    cities: ["Kuwait City", "Hawalli"],
  },
  {
    name: "Oman", code: "OM", currency: "USD", region: "middle_east",
    cities: ["Muscat", "Salalah"],
  },
  {
    name: "Bahrain", code: "BH", currency: "USD", region: "middle_east",
    cities: ["Manama"],
  },
  {
    name: "Yemen", code: "YE", currency: "USD", region: "middle_east",
    cities: ["Sanaa", "Aden", "Taiz"],
  },
  {
    name: "Iran", code: "IR", currency: "USD", region: "middle_east",
    cities: ["Tehran", "Isfahan", "Mashhad"],
  },

  /* ------------------------------- Europe -------------------------------- */
  {
    name: "Germany", code: "DE", currency: "EUR", region: "europe",
    cities: [
      "Berlin", "Hamburg", "Munich", "Cologne",
      "Frankfurt", "Stuttgart", "Düsseldorf", "Leipzig",
      "Dortmund", "Essen", "Bremen", "Dresden",
      "Hannover", "Nuremberg", "Duisburg", "Bochum",
      "Wuppertal", "Bielefeld", "Bonn", "Münster",
      "Karlsruhe", "Mannheim", "Augsburg", "Wiesbaden",
      "Kiel", "Freiburg", "Rostock", "Mainz",
      "Erfurt", "Saarbrücken", "Magdeburg", "Potsdam",
      "Schwerin", "Oldenburg", "Osnabrück", "Leverkusen",
      "Krefeld", "Oberhausen", "Hagen", "Hamm",
      "Mülheim", "Gelsenkirchen", "Herne", "Lünen",
      "Paderborn", "Gütersloh", "Recklinghausen", "Bottrop",
      "Moers", "Ratingen", "Villingen-Schwenningen", "Ulm",
      "Heilbronn", "Pforzheim", "Tübingen", "Reutlingen",
      "Konstanz", "Friedrichshafen", "Aalen", "Göppingen",
      "Ludwigsburg", "Esslingen", "Würzburg", "Regensburg",
      "Ingolstadt", "Fürth", "Erlangen", "Bamberg",
      "Bayreuth", "Landshut", "Passau", "Kempten",
      "Rosenheim", "Göttingen", "Braunschweig", "Wolfsburg",
      "Salzgitter", "Hildesheim", "Celle", "Lüneburg",
      "Flensburg", "Neumünster", "Darmstadt", "Offenbach",
      "Gießen", "Kassel", "Fulda", "Marburg",
      "Trier", "Koblenz", "Ludwigshafen", "Kaiserslautern",
      "Neustadt", "Speyer", "Worms", "Jena",
      "Gera", "Suhl", "Weimar", "Cottbus",
      "Frankfurt (Oder)", "Brandenburg", "Neubrandenburg", "Stralsund",
      "Greifswald", "Wismar", "Dessau", "Halle (Saale)",
    ],
  },
  {
    name: "Austria", code: "AT", currency: "EUR", region: "europe",
    cities: ["Vienna", "Salzburg", "Graz", "Linz"],
  },
  {
    name: "Switzerland", code: "CH", currency: "EUR", region: "europe",
    cities: ["Zurich", "Geneva", "Basel", "Bern"],
  },
  {
    name: "Netherlands", code: "NL", currency: "EUR", region: "europe",
    cities: ["Amsterdam", "Rotterdam", "The Hague", "Utrecht"],
  },
  {
    name: "Belgium", code: "BE", currency: "EUR", region: "europe",
    cities: ["Brussels", "Antwerp", "Ghent"],
  },
  {
    name: "France", code: "FR", currency: "EUR", region: "europe",
    cities: ["Paris", "Marseille", "Lyon", "Toulouse", "Nice", "Nantes"],
  },
  {
    name: "United Kingdom", code: "GB", currency: "GBP", region: "europe",
    cities: ["London", "Manchester", "Birmingham", "Leeds", "Glasgow", "Edinburgh", "Liverpool", "Bristol"],
  },
  {
    name: "Ireland", code: "IE", currency: "EUR", region: "europe",
    cities: ["Dublin", "Cork"],
  },
  {
    name: "Italy", code: "IT", currency: "EUR", region: "europe",
    cities: ["Rome", "Milan", "Naples", "Turin", "Florence"],
  },
  {
    name: "Spain", code: "ES", currency: "EUR", region: "europe",
    cities: ["Madrid", "Barcelona", "Valencia", "Seville", "Zaragoza"],
  },
  {
    name: "Portugal", code: "PT", currency: "EUR", region: "europe",
    cities: ["Lisbon", "Porto", "Faro"],
  },
  {
    name: "Sweden", code: "SE", currency: "EUR", region: "europe",
    cities: ["Stockholm", "Gothenburg", "Malmö"],
  },
  {
    name: "Norway", code: "NO", currency: "EUR", region: "europe",
    cities: ["Oslo", "Bergen"],
  },
  {
    name: "Denmark", code: "DK", currency: "EUR", region: "europe",
    cities: ["Copenhagen", "Aarhus"],
  },
  {
    name: "Finland", code: "FI", currency: "EUR", region: "europe",
    cities: ["Helsinki", "Espoo"],
  },
  {
    name: "Poland", code: "PL", currency: "EUR", region: "europe",
    cities: ["Warsaw", "Krakow", "Gdansk"],
  },
  {
    name: "Czechia", code: "CZ", currency: "EUR", region: "europe",
    cities: ["Prague", "Brno"],
  },
  {
    name: "Hungary", code: "HU", currency: "EUR", region: "europe",
    cities: ["Budapest"],
  },
  {
    name: "Romania", code: "RO", currency: "EUR", region: "europe",
    cities: ["Bucharest", "Cluj-Napoca"],
  },
  {
    name: "Greece", code: "GR", currency: "EUR", region: "europe",
    cities: ["Athens", "Thessaloniki"],
  },
  {
    name: "Croatia", code: "HR", currency: "EUR", region: "europe",
    cities: ["Zagreb", "Split"],
  },
  {
    name: "Ukraine", code: "UA", currency: "EUR", region: "europe",
    cities: ["Kyiv", "Lviv", "Odesa"],
  },
  {
    name: "Russia", code: "RU", currency: "EUR", region: "europe",
    cities: ["Moscow", "Saint Petersburg", "Kazan"],
  },

  /* ------------------------------ Americas ------------------------------- */
  {
    name: "United States", code: "US", currency: "USD", region: "americas",
    cities: ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia", "San Francisco", "Seattle", "Miami", "Boston", "Atlanta", "Dallas"],
  },
  {
    name: "Canada", code: "CA", currency: "USD", region: "americas",
    cities: ["Toronto", "Vancouver", "Montreal", "Calgary", "Ottawa"],
  },
  {
    name: "Mexico", code: "MX", currency: "USD", region: "americas",
    cities: ["Mexico City", "Guadalajara", "Monterrey", "Tijuana"],
  },
  {
    name: "Brazil", code: "BR", currency: "USD", region: "americas",
    cities: ["São Paulo", "Rio de Janeiro", "Brasília", "Salvador"],
  },
  {
    name: "Argentina", code: "AR", currency: "USD", region: "americas",
    cities: ["Buenos Aires", "Córdoba", "Rosario"],
  },
  {
    name: "Colombia", code: "CO", currency: "USD", region: "americas",
    cities: ["Bogotá", "Medellín", "Cali"],
  },
  {
    name: "Chile", code: "CL", currency: "USD", region: "americas",
    cities: ["Santiago", "Valparaíso"],
  },
  {
    name: "Peru", code: "PE", currency: "USD", region: "americas",
    cities: ["Lima"],
  },

  /* ---------------------------- Asia-Pacific ----------------------------- */
  {
    name: "China", code: "CN", currency: "USD", region: "asia_pacific",
    cities: ["Shanghai", "Beijing", "Shenzhen", "Guangzhou"],
  },
  {
    name: "Japan", code: "JP", currency: "USD", region: "asia_pacific",
    cities: ["Tokyo", "Osaka", "Kyoto", "Yokohama"],
  },
  {
    name: "South Korea", code: "KR", currency: "USD", region: "asia_pacific",
    cities: ["Seoul", "Busan"],
  },
  {
    name: "India", code: "IN", currency: "USD", region: "asia_pacific",
    cities: ["Mumbai", "Delhi", "Bangalore", "Hyderabad", "Chennai"],
  },
  {
    name: "Pakistan", code: "PK", currency: "USD", region: "asia_pacific",
    cities: ["Karachi", "Lahore", "Islamabad", "Faisalabad"],
  },
  {
    name: "Afghanistan", code: "AF", currency: "USD", region: "asia_pacific",
    cities: ["Kabul", "Kandahar"],
  },
  {
    name: "Bangladesh", code: "BD", currency: "USD", region: "asia_pacific",
    cities: ["Dhaka", "Chittagong"],
  },
  {
    name: "Singapore", code: "SG", currency: "USD", region: "asia_pacific",
    cities: ["Singapore"],
  },
  {
    name: "Malaysia", code: "MY", currency: "USD", region: "asia_pacific",
    cities: ["Kuala Lumpur", "Penang", "Johor Bahru"],
  },
  {
    name: "Indonesia", code: "ID", currency: "USD", region: "asia_pacific",
    cities: ["Jakarta", "Surabaya", "Bandung"],
  },
  {
    name: "Philippines", code: "PH", currency: "USD", region: "asia_pacific",
    cities: ["Manila", "Cebu", "Davao"],
  },
  {
    name: "Thailand", code: "TH", currency: "USD", region: "asia_pacific",
    cities: ["Bangkok", "Chiang Mai"],
  },
  {
    name: "Vietnam", code: "VN", currency: "USD", region: "asia_pacific",
    cities: ["Hanoi", "Ho Chi Minh City"],
  },
  {
    name: "Australia", code: "AU", currency: "USD", region: "asia_pacific",
    cities: ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide"],
  },
  {
    name: "New Zealand", code: "NZ", currency: "USD", region: "asia_pacific",
    cities: ["Auckland", "Wellington"],
  },

  /* ------------------------------- Africa -------------------------------- */
  {
    name: "Morocco", code: "MA", currency: "USD", region: "africa",
    cities: ["Casablanca", "Rabat", "Marrakesh", "Tangier"],
  },
  {
    name: "Algeria", code: "DZ", currency: "USD", region: "africa",
    cities: ["Algiers", "Oran"],
  },
  {
    name: "Tunisia", code: "TN", currency: "USD", region: "africa",
    cities: ["Tunis", "Sfax"],
  },
  {
    name: "Libya", code: "LY", currency: "USD", region: "africa",
    cities: ["Tripoli", "Benghazi"],
  },
  {
    name: "Sudan", code: "SD", currency: "USD", region: "africa",
    cities: ["Khartoum", "Omdurman"],
  },
  {
    name: "Somalia", code: "SO", currency: "USD", region: "africa",
    cities: ["Mogadishu", "Hargeisa"],
  },
  {
    name: "Nigeria", code: "NG", currency: "USD", region: "africa",
    cities: ["Lagos", "Abuja", "Kano"],
  },
  {
    name: "Kenya", code: "KE", currency: "USD", region: "africa",
    cities: ["Nairobi", "Mombasa"],
  },
  {
    name: "Ethiopia", code: "ET", currency: "USD", region: "africa",
    cities: ["Addis Ababa"],
  },
  {
    name: "Ghana", code: "GH", currency: "USD", region: "africa",
    cities: ["Accra"],
  },
  {
    name: "Senegal", code: "SN", currency: "USD", region: "africa",
    cities: ["Dakar"],
  },
  {
    name: "Tanzania", code: "TZ", currency: "USD", region: "africa",
    cities: ["Dar es Salaam"],
  },
  {
    name: "South Africa", code: "ZA", currency: "USD", region: "africa",
    cities: ["Johannesburg", "Cape Town", "Durban"],
  },
];

/* --------------------------- derived flat lists --------------------------- */

/** Flat list of every city (keeps the legacy shape used across the app). */
/**
 * Aktive Märkte. Vorerst nur Syrien und Deutschland — weitere Länder kommen
 * später dazu, indem man sie hier ergänzt. Alle Auswahlfelder (Ort, Anzeige
 * aufgeben, Profil) filtern über ACTIVE_COUNTRIES, nicht über COUNTRIES_DATA.
 */
export const ACTIVE_COUNTRY_NAMES = ["Syria", "Germany"] as const;

export const ACTIVE_COUNTRIES: CountryEntry[] = COUNTRIES_DATA.filter((c) =>
  (ACTIVE_COUNTRY_NAMES as readonly string[]).includes(c.name),
);

export const ACTIVE_CITIES: CityEntry[] = ACTIVE_COUNTRIES.flatMap((c) =>
  c.cities.map((city) => ({
    city,
    country: c.name,
    code: c.code,
    currency: c.currency,
  })),
);

export const GLOBAL_CITIES: CityEntry[] = COUNTRIES_DATA.flatMap((c) =>
  c.cities.map((city) => ({
    city,
    country: c.name,
    code: c.code,
    currency: c.currency,
  })),
);

/** Country names in registry order (Middle East first, then by region). */
export const COUNTRIES: string[] = COUNTRIES_DATA.map((c) => c.name);

const COUNTRY_BY_NAME = new Map(COUNTRIES_DATA.map((c) => [c.name.toLowerCase(), c]));
const CITY_INDEX = new Map(
  GLOBAL_CITIES.map((c) => [c.city.toLowerCase(), c] as const),
);

export function findCity(name: string): CityEntry | undefined {
  return CITY_INDEX.get(name.trim().toLowerCase());
}

export function findCountry(name: string): CountryEntry | undefined {
  return COUNTRY_BY_NAME.get(name.trim().toLowerCase());
}

/** Unicode flag emoji derived from the ISO 3166-1 alpha-2 code. */
export function flagEmoji(code: string): string {
  if (code.length !== 2) return "";
  return String.fromCodePoint(
    ...[...code.toUpperCase()].map((ch) => 127397 + ch.charCodeAt(0)),
  );
}

/** Flag for a country name ("" when unknown). */
export function countryFlag(name: string): string {
  return flagEmoji(findCountry(name)?.code ?? "");
}

/** Cities of a country, or [] when unknown. */
export function citiesOf(country: string): string[] {
  return findCountry(country)?.cities ?? [];
}
