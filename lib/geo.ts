// Country ISO-code helpers for the live geo map.
// Names + rough centroid coordinates [lng, lat] for markers when precise
// lat/lng headers aren't available.

export const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  MX: "Mexico",
  BR: "Brazil",
  AR: "Argentina",
  GB: "United Kingdom",
  IE: "Ireland",
  FR: "France",
  DE: "Germany",
  NL: "Netherlands",
  BE: "Belgium",
  ES: "Spain",
  PT: "Portugal",
  IT: "Italy",
  CH: "Switzerland",
  AT: "Austria",
  SE: "Sweden",
  NO: "Norway",
  DK: "Denmark",
  FI: "Finland",
  PL: "Poland",
  CZ: "Czechia",
  RO: "Romania",
  UA: "Ukraine",
  RU: "Russia",
  TR: "Turkey",
  GR: "Greece",
  IN: "India",
  PK: "Pakistan",
  CN: "China",
  JP: "Japan",
  KR: "South Korea",
  ID: "Indonesia",
  PH: "Philippines",
  TH: "Thailand",
  VN: "Vietnam",
  MY: "Malaysia",
  SG: "Singapore",
  AU: "Australia",
  NZ: "New Zealand",
  ZA: "South Africa",
  NG: "Nigeria",
  EG: "Egypt",
  MA: "Morocco",
  AE: "United Arab Emirates",
  SA: "Saudi Arabia",
  IL: "Israel",
  CO: "Colombia",
  CL: "Chile",
  PE: "Peru",
}

// [lng, lat] centroids.
export const COUNTRY_CENTROIDS: Record<string, [number, number]> = {
  US: [-98.5, 39.8],
  CA: [-106.3, 56.1],
  MX: [-102.5, 23.6],
  BR: [-51.9, -14.2],
  AR: [-63.6, -38.4],
  GB: [-1.5, 52.4],
  IE: [-8.2, 53.4],
  FR: [2.2, 46.2],
  DE: [10.4, 51.2],
  NL: [5.3, 52.1],
  BE: [4.5, 50.5],
  ES: [-3.7, 40.4],
  PT: [-8.2, 39.4],
  IT: [12.6, 41.9],
  CH: [8.2, 46.8],
  AT: [14.6, 47.5],
  SE: [18.6, 60.1],
  NO: [8.5, 60.5],
  DK: [9.5, 56.3],
  FI: [25.7, 61.9],
  PL: [19.1, 51.9],
  CZ: [15.5, 49.8],
  RO: [24.9, 45.9],
  UA: [31.2, 48.4],
  RU: [90.0, 61.5],
  TR: [35.2, 39.0],
  GR: [21.8, 39.1],
  IN: [78.9, 20.6],
  PK: [69.3, 30.4],
  CN: [104.2, 35.9],
  JP: [138.3, 36.2],
  KR: [127.8, 35.9],
  ID: [113.9, -0.8],
  PH: [121.8, 12.9],
  TH: [100.9, 15.9],
  VN: [108.3, 14.1],
  MY: [101.98, 4.2],
  SG: [103.8, 1.35],
  AU: [133.8, -25.3],
  NZ: [174.9, -40.9],
  ZA: [22.9, -30.6],
  NG: [8.7, 9.1],
  EG: [30.8, 26.8],
  MA: [-7.1, 31.8],
  AE: [53.8, 23.4],
  SA: [45.1, 23.9],
  IL: [34.9, 31.0],
  CO: [-74.3, 4.6],
  CL: [-71.5, -35.7],
  PE: [-75.0, -9.2],
}

export function countryName(code: string | null | undefined): string {
  if (!code) return "Unknown"
  return COUNTRY_NAMES[code.toUpperCase()] ?? code.toUpperCase()
}

export function countryCentroid(code: string | null | undefined): [number, number] | null {
  if (!code) return null
  return COUNTRY_CENTROIDS[code.toUpperCase()] ?? null
}

// Deterministic demo geo for local/preview where Vercel IP headers are absent.
// Only used outside production so the map is demonstrable during development.
const DEMO_CODES = Object.keys(COUNTRY_CENTROIDS)

export function devGeoForId(id: string): {
  country: string
  countryName: string
  city: string | null
  lat: number
  lng: number
} {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  const code = DEMO_CODES[h % DEMO_CODES.length]
  const [lng, lat] = COUNTRY_CENTROIDS[code]
  // small jitter so multiple demo visitors don't stack exactly
  const jLat = ((h % 200) / 100 - 1) * 2
  const jLng = (((h >> 3) % 200) / 100 - 1) * 2
  return {
    country: code,
    countryName: COUNTRY_NAMES[code] ?? code,
    city: null,
    lat: lat + jLat,
    lng: lng + jLng,
  }
}
