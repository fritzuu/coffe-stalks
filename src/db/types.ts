export type PlaceStatus = "visited" | "wishlist";

export type StampStyle = "classic-round" | "double-rect" | "roastery-oval";

export const QUICK_TAGS = [
  "Slow Bar",
  "Manual Brew",
  "WFH-Friendly",
  "Cozy",
  "Roastery",
  "Outdoor",
] as const;

export const BREW_METHODS = [
  "V60 / Pour Over",
  "Espresso",
  "Iced Latte",
  "Cold Brew",
  "Manual Brew",
  "Signature Mocktail",
] as const;

export const FLAVOR_NOTES = [
  "Fruity",
  "Floral",
  "Nutty",
  "Chocolatey",
  "Creamy",
  "Caramel",
  "Bright",
  "Bold",
] as const;

export type QuickTag = (typeof QUICK_TAGS)[number];
export type BrewMethod = (typeof BREW_METHODS)[number];
export type FlavorNote = (typeof FLAVOR_NOTES)[number];

export interface Place {
  id: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  status: PlaceStatus;
  stampStyle: StampStyle;
  createdAt: string;
  updatedAt: string;
}

export interface Visit {
  id: string;
  placeId: string;
  visitedAt: string;
  menuOrdered: string | null;
  brewMethod: string | null;
  flavorNotes: string[];
  priceIdr: number | null;
  rating: number | null;
  coffeeRating: number | null;
  placeRating: number | null;
  notes: string | null;
  tags: string[];
  coffeePhotoPath: string | null;
  interiorPhotoPath: string | null;
  createdAt: string;
}

export interface PlaceWithVisits extends Place {
  visits: Visit[];
  visitCount: number;
  latestVisit: Visit | null;
  averageRating: number | null;
  averageCoffeeRating: number | null;
  averagePlaceRating: number | null;
}

export interface PassportStats {
  totalPlaces: number;
  visitedPlaces: number;
  wishlistPlaces: number;
  uniqueAreas: number;
  totalStamps: number;
}

export interface CreatePlaceInput {
  id?: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  status: PlaceStatus;
  stampStyle?: StampStyle;
}

export interface UpdatePlaceInput {
  name?: string;
  area?: string;
  latitude?: number;
  longitude?: number;
  status?: PlaceStatus;
  stampStyle?: StampStyle;
}

export interface CreateVisitInput {
  id?: string;
  placeId: string;
  visitedAt?: string;
  menuOrdered?: string | null;
  brewMethod?: string | null;
  flavorNotes?: string[];
  priceIdr?: number | null;
  rating?: number | null;
  coffeeRating?: number | null;
  placeRating?: number | null;
  notes?: string | null;
  tags?: string[];
  coffeePhotoPath?: string | null;
  interiorPhotoPath?: string | null;
}

export interface UpdateVisitInput {
  visitedAt?: string;
  menuOrdered?: string | null;
  brewMethod?: string | null;
  flavorNotes?: string[];
  priceIdr?: number | null;
  rating?: number | null;
  coffeeRating?: number | null;
  placeRating?: number | null;
  notes?: string | null;
  tags?: string[];
  coffeePhotoPath?: string | null;
  interiorPhotoPath?: string | null;
}

export interface SqlExecutor {
  execute(sql: string, bindValues?: unknown[]): Promise<{ rowsAffected: number }>;
  select<T>(sql: string, bindValues?: unknown[]): Promise<T[]>;
}
