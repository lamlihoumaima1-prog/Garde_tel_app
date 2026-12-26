export interface TargetCity {
  id: string;
  nameAr: string;
  nameEn: string;
  postalCode: string;
  lat: number;
  lng: number;
  radiusKm: number;
}

export type GpsSourceMode =
  | "device-gps"
  | "aligned-beacon"
  | "discrepancy-remote"
  | "spoofed-mock";

export interface GpsReading {
  lat: number;
  lng: number;
  accuracyMeters: number;
  source: GpsSourceMode;
  isSpoofDetected: boolean;
  timestamp: number;
  error?: string;
}

export interface HardwareContext {
  fingerprintId: string;
  platformLabel: string;
  screenGeometry: string;
  timezone: string;
  hardwareThreads: number;
  networkOnline: boolean;
  networkLinkLabel: string;
  simStatusLabel: string;
  simPresent: boolean;
}

export interface PhysicalCardState {
  cardSecret: string;
  cardSerial: string;
  status: "unbound" | "bound" | "invalid";
  boundTimestamp: number | null;
}

export interface CryptographicUnlockToken {
  token: string;
  issuedAt: number;
  expiresAt: number;
  cityLabel: string;
  fingerprintId: string;
  cardSerial: string;
  compositeDigest: string;
}

export interface IntrusionLogEntry {
  id: string;
  timestamp: number;
  fingerprintId: string;
  targetCity: string;
  reasons: string[];
  attemptedComposite: string;
}

export interface ProtectedApp {
  id: string;
  nameAr: string;
  descriptionAr: string;
  iconName: string;
  isProtected: boolean;
  appGuardRequired?: boolean;
  category: "vault" | "network" | "documents" | "media" | "banking";
}

export interface VaultDocument {
  id: string;
  title: string;
  category: string;
  size: string;
  encryptedHash: string;
  date: string;
  dataUrl?: string;
  folderId?: string;
}

export interface VaultSession {
  isUnlocked: boolean;
  sealStatus: "locked" | "pending_assistant" | "seal_ready" | "unlocked";
  token: string | null;
  activatedAt: number | null;
  expiresInSeconds: number;
  cloudSyncEnabled: boolean;
}

export interface UserProfile {
  fullName: string;
  phone: string;
  email: string;
  postalCode: string;
  pin: string;
  avatarUrl: string;
  digitalSignatureId: string;
  createdAt: number;
  country?: string;
  address?: string;
  language?: string;
  phoneVerified?: boolean;
  networkLineNumber?: string;
  networkSameAsPhone?: boolean;
  phoneNetVerifiedAt?: number;
  locationLockEnabled?: boolean;
  homeLat?: number;
  homeLng?: number;
  locationRadiusMeters?: number;
  locationVerifiedAt?: number;
}



