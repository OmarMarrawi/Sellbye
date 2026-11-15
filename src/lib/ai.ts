import ZAI from "z-ai-web-dev-sdk";
import type { Currency, PriceSuggestionDTO } from "./types";

/** Base second-hand price anchors per category slug (EUR). */
const CATEGORY_BASE_PRICE: Record<string, number> = {
  electronics: 300,
  computers: 700,
  vehicles: 12000,
  bicycles: 400,
  furniture: 200,
  home: 80,
  fashion: 60,
  music: 350,
  baby: 120,
  sports: 90,
  pets: 150,
  free: 0,
};

const CONDITION_MULTIPLIER: Record<string, number> = {
  new: 1.0,
  like_new: 0.8,
  good: 0.6,
  used: 0.4,
};

const REPLY_TEMPLATES: { match: RegExp; reply: (ctx: SellerReplyContext) => string }[] = [
  {
    match: /\b(available|still there|sold|verfügbar)\b/i,
    reply: (c) =>
      `Hi! Yes, "${c.listingTitle}" is still available. Feel free to come have a look or make me an offer.`,
  },
  {
    match: /\b(price|cheaper|discount|last|offer|nego)\b/i,
    reply: (c) =>
      `The price is ${c.price} ${c.currency}, but I'm open to a reasonable offer if you can pick it up soon.`,
  },
  {
    match: /\b(ship|versand|post|deliver)\b/i,
    reply: (c) =>
      `I'd prefer pickup in ${c.city}, but shipping could work at the buyer's cost. Let me know!`,
  },
  {
    match: /\b(condition|zustand|defect|broken|scratches)\b/i,
    reply: () =>
      `It's in the condition described in the ad - well kept and fully functional. Happy to send more photos if you like.`,
  },
  {
    match: /\b(hi|hello|hey|halo|moin)\b/i,
    reply: (c) =>
      `Hello! Thanks for your interest in "${c.listingTitle}". It's still available - what would you like to know?`,
  },
];

export interface SellerReplyContext {
  sellerName: string;
  listingTitle: string;
  price: number;
  currency: Currency;
  city: string;
  buyerMessage: string;
}

export function fallbackSellerReply(ctx: SellerReplyContext): string {
  for (const tpl of REPLY_TEMPLATES) {
    if (tpl.match.test(ctx.buyerMessage)) return tpl.reply(ctx);
  }
  return `Thanks for your message! "${ctx.listingTitle}" is still available - just let me know when you'd like to pick it up in ${ctx.city}.`;
}

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/**
 * Generate an in-character seller reply with the LLM.
 * Returns null when the AI service is unavailable (caller falls back).
 */
export async function generateSellerReply(
  ctx: SellerReplyContext,
  history: ChatTurn[],
): Promise<string | null> {
  try {
    const zai = await ZAI.create();
    const system = [
      `You are ${ctx.sellerName}, a private seller on a classifieds marketplace app (similar to eBay Kleinanzeigen, but global).`,
      `You are selling: "${ctx.listingTitle}" for ${ctx.price} ${ctx.currency}, pickup in ${ctx.city}.`,
      `Reply to the buyer in a realistic, brief chat style: 1-2 short sentences, max 40 words.`,
      `Stay in character as the seller, be friendly and direct, answer the buyer's question.`,
      `If the buyer makes a low offer, counter it politely. Never mention that you are an AI. Plain text only, no emojis, no markdown.`,
    ].join(" ");
    const completion = await zai.chat.completions.create({
      messages: [
        { role: "assistant", content: system } as ChatTurn,
        ...history,
        { role: "user", content: ctx.buyerMessage } as ChatTurn,
      ],
      thinking: { type: "disabled" },
    });
    const content = completion.choices[0]?.message?.content?.trim();
    if (!content) return null;
    // Keep replies chat-length: collapse whitespace and cap length.
    const clean = content.replace(/\s+/g, " ").trim();
    return clean.length > 320 ? `${clean.slice(0, 300)}...` : clean;
  } catch {
    return null;
  }
}

/**
 * Suggest a second-hand market price for an ad via LLM.
 * Falls back to a category x condition heuristic when AI is unavailable.
 */
export async function suggestPrice(input: {
  title: string;
  categorySlug: string;
  categoryName: string;
  condition: string;
  currency: Currency;
  description?: string;
}): Promise<PriceSuggestionDTO> {
  const heuristic = (): PriceSuggestionDTO => {
    const base = CATEGORY_BASE_PRICE[input.categorySlug] ?? 100;
    const mult = CONDITION_MULTIPLIER[input.condition] ?? 0.6;
    const mid = Math.max(1, Math.round(base * mult));
    const min = Math.max(1, Math.round(mid * 0.75));
    const max = Math.round(mid * 1.25);
    return { min, max, suggested: mid, currency: input.currency, source: "heuristic" };
  };

  try {
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: "assistant",
          content:
            "You are a pricing assistant for a global second-hand classifieds marketplace. Given an ad, estimate realistic used-market prices. Respond with ONLY valid JSON, no other text: {\"min\": number, \"max\": number, \"suggested\": number}. All three values in the requested currency, min <= suggested <= max.",
        },
        {
          role: "user",
          content: JSON.stringify({
            title: input.title,
            category: input.categoryName,
            condition: input.condition,
            currency: input.currency,
            description: (input.description ?? "").slice(0, 500),
          }),
        },
      ],
      thinking: { type: "disabled" },
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]) as { min?: number; max?: number; suggested?: number };
      if (
        typeof parsed.suggested === "number" &&
        parsed.suggested > 0 &&
        typeof parsed.min === "number" &&
        typeof parsed.max === "number" &&
        parsed.min > 0 &&
        parsed.max >= parsed.min
      ) {
        return {
          min: Math.round(parsed.min),
          max: Math.round(parsed.max),
          suggested: Math.round(parsed.suggested),
          currency: input.currency,
          source: "ai",
        };
      }
    }
    return heuristic();
  } catch {
    return heuristic();
  }
}
