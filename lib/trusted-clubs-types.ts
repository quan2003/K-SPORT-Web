export type TrustedClubType = "club" | "dojo" | "federation" | "center";

export type TrustedClubItem = {
  id: string;
  name: string;
  shortName: string;
  type: TrustedClubType;
  location: string;
  logo: string;
  athleteCount: number;
  tournamentsUsed: number;
  quote: string;
  contactPerson?: string;
  website?: string;
  isActive: boolean;
  featured: boolean;
  order: number;
};

export type TrustedClubsConfig = {
  showOnHome: boolean;
  heading: string;
  subheading: string;
  items: TrustedClubItem[];
  updatedAt: string;
};

export const TRUSTED_CLUB_TYPE_LABELS: Record<TrustedClubType, string> = {
  club: "CLB Karate",
  dojo: "Võ đường",
  federation: "Liên đoàn / Hội",
  center: "Trung tâm TDTT",
};

