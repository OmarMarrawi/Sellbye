export type Currency = "EUR" | "USD" | "GBP" | "SYP";

export type PriceType = "fixed" | "negotiable" | "free" | "swap";

export type Condition = "new" | "like_new" | "good" | "used";

export type ListingStatus = "active" | "sold" | "deleted";

export type SortOption = "newest" | "price_asc" | "price_desc" | "popular";

export type Lang = "ar" | "de";

export interface UserDTO {
  id: string;
  name: string;
  email: string | null;
  city: string;
  country: string;
  language: string;
  isDemoSeller: boolean;
  createdAt: string;
}

export interface CategoryDTO {
  id: string;
  /** Slug stored on the Category row, e.g. "fashion" or "fashion/women/shoes". */
  slug: string;
  /** English name (fallback when a language has no translation). */
  name: string;
  /** Localized names keyed by language code: { en, de, ar }. */
  names: Record<string, string>;
  icon: string;
  /** Full slug path from the top level, e.g. "fashion/women/shoes". */
  path: string;
  /** 1 = top level, 2 = subcategory, 3 = leaf. */
  depth: number;
  /** Number of active listings in this node and its descendants. */
  count: number;
  children: CategoryDTO[];
}

export interface CategoryRefDTO {
  id: string;
  slug: string;
  name: string;
  icon: string;
  /** Full slug path from the top level, e.g. "fashion/women/shoes". */
  path: string;
  /** 1 = top level, 2 = subcategory, 3 = leaf. */
  depth: number;
}

export interface SellerDTO {
  id: string;
  name: string;
  city: string;
  country: string;
  isDemoSeller: boolean;
  createdAt: string;
}

export interface ListingDTO {
  id: string;
  title: string;
  description: string;
  price: number;
  currency: Currency;
  priceType: PriceType;
  condition: Condition;
  category: CategoryRefDTO;
  seller: SellerDTO;
  city: string;
  country: string;
  images: string[];
  status: ListingStatus;
  views: number;
  featured: boolean;
  delivery: boolean;
  createdAt: string;
  favoriteCount: number;
  isFavorite: boolean;
}

export interface MessageDTO {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface ConversationListItemDTO {
  id: string;
  viewerRole: "buyer" | "seller";
  otherUser: { id: string; name: string; isDemoSeller: boolean };
  listing: {
    id: string;
    title: string;
    images: string[];
    price: number;
    currency: Currency;
    priceType: PriceType;
    status: ListingStatus;
  };
  lastMessage: MessageDTO | null;
  unreadCount: number;
  lastMessageAt: string;
}

export interface ConversationDetailDTO {
  conversation: ConversationListItemDTO;
  messages: MessageDTO[];
}

export interface ListingsPageDTO {
  items: ListingDTO[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface PriceSuggestionDTO {
  min: number;
  max: number;
  suggested: number;
  currency: Currency;
  source: "ai" | "heuristic";
}

export interface ListingsQuery {
  page?: number;
  pageSize?: number;
  q?: string;
  category?: string;
  conditions?: string[];
  min?: number;
  max?: number;
  location?: string;
  country?: string;
  sort?: SortOption;
  sellerId?: string;
  status?: ListingStatus | "all";
  featured?: boolean;
  excludeId?: string;
  viewerId?: string;
}

/* ----------------------------- gold ticker ----------------------------- */

export type MetalSymbol = "XAU" | "XAG";

export interface MetalQuoteDTO {
  /** Spot price per troy ounce in USD. */
  usdPerOunce: number;
  /** Spot price per gram in USD (ounce / 31.1034768). */
  usdPerGram: number;
  /** Absolute change vs. reference close, in USD per ounce. null if unknown yet. */
  changeUsdPerOunce: number | null;
  /** Relative change vs. reference close in percent. null if unknown yet. */
  changePercent: number | null;
  /** Reference close used for the change (USD per ounce). null if unknown yet. */
  previousCloseUsdPerOunce: number | null;
}

export interface GoldPriceDTO {
  gold: MetalQuoteDTO;
  silver: MetalQuoteDTO;
  /** FX rates per 1 USD, e.g. { USD: 1, EUR: 0.905, GBP: 0.756 }. */
  rates: Record<Currency, number>;
  /** Syrian pounds (SYP) per 1 US dollar - shown in the USD/SYP dropdown. */
  sypPerUsd: number;
  /** True when sypPerUsd comes from the built-in constant, not a live source. */
  sypStale: boolean;
  /** Price data source, e.g. "gold-api.com". */
  source: string;
  /** FX data source, e.g. "frankfurter.dev". */
  fxSource: string;
  /** ISO timestamp of the moment the spot data was fetched upstream. */
  fetchedAt: string;
  /** True when serving fallback/cached values because upstreams failed. */
  stale: boolean;
}
