import { TargetCity } from "../types";

export const TARGET_CITIES: TargetCity[] = [
  {
    id: "les-mureaux",
    nameAr: "لي مورو، فرنسا",
    nameEn: "Les Mureaux, FR",
    postalCode: "78130",
    lat: 48.9892,
    lng: 1.9154,
    radiusKm: 6.5,
  },
  {
    id: "paris",
    nameAr: "باريس، فرنسا",
    nameEn: "Paris, FR",
    postalCode: "75001",
    lat: 48.8566,
    lng: 2.3522,
    radiusKm: 10,
  },
  {
    id: "rabat",
    nameAr: "الرباط، المغرب",
    nameEn: "Rabat, MA",
    postalCode: "10000",
    lat: 34.0209,
    lng: -6.8416,
    radiusKm: 10,
  },
  {
    id: "casablanca",
    nameAr: "الدار البيضاء، المغرب",
    nameEn: "Casablanca, MA",
    postalCode: "20000",
    lat: 33.5731,
    lng: -7.5898,
    radiusKm: 12,
  },
  {
    id: "dubai",
    nameAr: "دبي، الإمارات",
    nameEn: "Dubai, AE",
    postalCode: "00000",
    lat: 25.2048,
    lng: 55.2708,
    radiusKm: 15,
  },
];

export interface RegisteredCardRecord {
  secret: string;
  serial: string;
  holderLabel: string;
}

export const REGISTERED_PHYSICAL_CARDS: RegisteredCardRecord[] = [
  { secret: "519", serial: "CARD-78130-A9", holderLabel: "بطاقة الأمان الرئيسية #A9" },
  { secret: "842", serial: "CARD-78130-B4", holderLabel: "بطاقة الاحتياط الميداني #B4" },
  { secret: "307", serial: "CARD-78130-C1", holderLabel: "بطاقة التحقق المزدوج #C1" },
];
