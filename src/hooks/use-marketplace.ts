"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { chatRoom } from "@/lib/chat-socket";
import type {
  ConversationDetailDTO,
  ConversationListItemDTO,
  Currency,
  GoldPriceDTO,
  ListingsPageDTO,
  ListingDTO,
  MessageDTO,
  PriceSuggestionDTO,
  CategoryDTO,
  SortOption,
  UserDTO,
} from "@/lib/types";

/* ------------------------------- me --------------------------------- */

export function useBootstrapUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id?: string } = {}): Promise<UserDTO> => {
      const res = await api<{ user: UserDTO }>("/api/me", {
        method: "POST",
        json: input.id ? { id: input.id } : {},
      });
      return res.user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["me"], user);
    },
  });
}

/* ---------------------------- categories ---------------------------- */

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      api<{ categories: CategoryDTO[] }>("/api/categories").then((r) => r.categories),
    staleTime: 60_000,
  });
}

/* ---------------------------- gold ticker --------------------------- */

/**
 * Live gold & silver spot prices (shown in the ticker above the search
 * field). Refreshes every 60s; the backend caches upstream responses.
 */
export function useGoldPrice() {
  return useQuery({
    queryKey: ["gold-price"],
    queryFn: () => api<GoldPriceDTO>("/api/gold-price"),
    staleTime: 55_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

/* ----------------------------- listings ----------------------------- */

export interface ListingsFilters {
  q?: string;
  categorySlug?: string;
  conditions?: string[];
  min?: number;
  max?: number;
  location?: string | null;
  /** Country filter - whole-country listings when no city is set. */
  country?: string | null;
  sort?: SortOption;
  sellerId?: string;
  status?: "active" | "sold" | "all";
  featured?: boolean;
  excludeId?: string;
  pageSize?: number;
}

function buildListingsQuery(
  filters: ListingsFilters,
  viewerId: string | null,
  page: number,
): string {
  const sp = new URLSearchParams();
  sp.set("page", String(page));
  if (viewerId) sp.set("viewerId", viewerId);
  if (filters.q) sp.set("q", filters.q);
  if (filters.categorySlug) sp.set("category", filters.categorySlug);
  if (filters.conditions?.length) sp.set("conditions", filters.conditions.join(","));
  if (filters.min !== undefined) sp.set("min", String(filters.min));
  if (filters.max !== undefined) sp.set("max", String(filters.max));
  if (filters.location) sp.set("location", filters.location);
  if (filters.country) sp.set("country", filters.country);
  if (filters.sort) sp.set("sort", filters.sort);
  if (filters.sellerId) sp.set("sellerId", filters.sellerId);
  if (filters.status) sp.set("status", filters.status);
  if (filters.featured) sp.set("featured", "1");
  if (filters.excludeId) sp.set("excludeId", filters.excludeId);
  if (filters.pageSize) sp.set("pageSize", String(filters.pageSize));
  return `/api/listings?${sp.toString()}`;
}

export function useListings(filters: ListingsFilters, viewerId: string | null) {
  return useInfiniteQuery({
    queryKey: ["listings", filters, viewerId],
    queryFn: ({ pageParam }) =>
      api<ListingsPageDTO>(buildListingsQuery(filters, viewerId, pageParam)),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: viewerId !== undefined,
  });
}

export function useListing(id: string | undefined, viewerId: string | null) {
  return useQuery({
    queryKey: ["listing", id, viewerId],
    queryFn: () =>
      api<{ listing: ListingDTO; similar: ListingDTO[] }>(
        `/api/listings/${id}?viewerId=${viewerId ?? ""}`,
      ),
    enabled: Boolean(id) && Boolean(viewerId),
  });
}

export function useCountView() {
  return useMutation({
    mutationFn: (id: string) =>
      api<{ views: number }>(`/api/listings/${id}/view`, { method: "POST" }),
  });
}

export interface CreateListingInput {
  userId: string;
  title: string;
  description: string;
  price: number;
  currency: Currency;
  priceType: "fixed" | "negotiable" | "free" | "swap";
  condition: "new" | "like_new" | "good" | "used";
  categorySlug: string;
  city: string;
  country: string;
  images: string[];
  delivery: boolean;
}

export function useCreateListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateListingInput) =>
      api<{ listing: ListingDTO }>("/api/listings", { method: "POST", json: input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useSetListingStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId, status }: { id: string; userId: string; status: "active" | "sold" }) =>
      api<{ listing: ListingDTO }>(`/api/listings/${id}`, {
        method: "PATCH",
        json: { userId, status },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["listing"] });
    },
  });
}

/** Edit a listing: the same fields as creating one, plus the listing id. */
export function useUpdateListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      userId,
      patch,
    }: {
      id: string;
      userId: string;
      patch: Omit<CreateListingInput, "userId">;
    }) =>
      api<{ listing: ListingDTO }>(`/api/listings/${id}`, {
        method: "PATCH",
        json: { userId, ...patch },
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["listing", res.listing.id] });
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
}

export function useDeleteListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) =>
      api<{ ok: boolean }>(`/api/listings/${id}?userId=${userId}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
}

/* ----------------------------- favorites ---------------------------- */

function patchListingsCache(
  queryClient: ReturnType<typeof useQueryClient>,
  listingId: string,
  patch: (l: ListingDTO) => ListingDTO,
) {
  queryClient.setQueriesData<{ pages: ListingsPageDTO[]; pageParams: unknown[] }>(
    { queryKey: ["listings"] },
    (data) =>
      data
        ? {
            ...data,
            pages: data.pages.map((p) => ({
              ...p,
              items: p.items.map((l) => (l.id === listingId ? patch(l) : l)),
            })),
          }
        : data,
  );
}

export function useToggleFavorite(viewerId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ listingId }: { listingId: string }) =>
      api<{ favorited: boolean; favoriteCount: number }>("/api/favorites", {
        method: "POST",
        json: { userId: viewerId, listingId },
      }),
    onMutate: async ({ listingId }) => {
      // optimistic flip
      patchListingsCache(queryClient, listingId, (l) => ({
        ...l,
        isFavorite: !l.isFavorite,
        favoriteCount: l.favoriteCount + (l.isFavorite ? -1 : 1),
      }));
      queryClient.setQueryData<{ listing: ListingDTO; similar: ListingDTO[] }>(
        ["listing", listingId, viewerId],
        (data) =>
          data
            ? {
                ...data,
                listing: {
                  ...data.listing,
                  isFavorite: !data.listing.isFavorite,
                  favoriteCount:
                    data.listing.favoriteCount + (data.listing.isFavorite ? -1 : 1),
                },
              }
            : data,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["listing"] });
    },
  });
}

export function useFavorites(viewerId: string | null) {
  return useQuery({
    queryKey: ["favorites", viewerId],
    queryFn: () =>
      api<{ items: ListingDTO[] }>(`/api/favorites?userId=${viewerId}`).then(
        (r) => r.items,
      ),
    enabled: Boolean(viewerId),
  });
}

/* --------------------------- conversations -------------------------- */

export function useConversations(viewerId: string | null) {
  return useQuery({
    queryKey: ["conversations", viewerId],
    queryFn: () =>
      api<{ items: ConversationListItemDTO[] }>(
        `/api/conversations?userId=${viewerId}`,
      ).then((r) => r.items),
    enabled: Boolean(viewerId),
    refetchInterval: 20_000,
  });
}

export function useConversationDetail(
  conversationId: string | undefined,
  viewerId: string | null,
) {
  return useQuery({
    queryKey: ["messages", conversationId],
    queryFn: () =>
      api<ConversationDetailDTO>(
        `/api/conversations/${conversationId}?viewerId=${viewerId}`,
      ),
    enabled: Boolean(conversationId) && Boolean(viewerId),
  });
}

export function useStartConversation() {
  return useMutation({
    mutationFn: ({ listingId, buyerId }: { listingId: string; buyerId: string }) =>
      api<{ conversationId: string }>("/api/conversations", {
        method: "POST",
        json: { listingId, buyerId },
      }),
  });
}

export function useSendMessage(conversationId: string, viewerId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ content }: { content: string }) =>
      api<{ message: MessageDTO; reply: MessageDTO | null }>(
        `/api/conversations/${conversationId}/messages`,
        { method: "POST", json: { senderId: viewerId, content } },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

/* -------------------------------- AI -------------------------------- */

export function useSuggestPrice() {
  return useMutation({
    mutationFn: (input: {
      title: string;
      categorySlug: string;
      categoryName: string;
      condition: "new" | "like_new" | "good" | "used";
      currency: Currency;
      description?: string;
    }) =>
      api<{ suggestion: PriceSuggestionDTO }>("/api/ai/price", {
        method: "POST",
        json: input,
      }).then((r) => r.suggestion),
  });
}

/* ------------------------------ socket ------------------------------ */

export function conversationRoomName(conversationId: string) {
  return chatRoom(conversationId);
}
