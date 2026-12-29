/**
 * End-to-end API smoke test against a running Sellbye server.
 *
 *   BASE_URL=http://127.0.0.1:3000 bun scripts/smoke.ts
 *
 * Exercises the full happy path for both the native (Bearer token) and the
 * legacy web (cookie / claimed id) flows and cleans up the data it creates.
 */
const BASE = (process.env.BASE_URL ?? "http://127.0.0.1:3000").replace(/\/+$/, "");

let passed = 0;
let failed = 0;

function check(name: string, condition: unknown, detail?: unknown) {
  if (condition) {
    passed += 1;
    console.log(`  ok   ${name}`);
  } else {
    failed += 1;
    console.error(`  FAIL ${name}`, detail ?? "");
  }
}

async function call(
  path: string,
  opts: { method?: string; token?: string; body?: unknown; form?: FormData } = {},
) {
  const headers: Record<string, string> = {};
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}${path}`, {
    method: opts.method ?? "GET",
    headers,
    body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, json, text, headers: res.headers };
}

const PNG_BYTES = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
);

async function main() {
  console.log(`Smoke test against ${BASE}`);
  const createdListings: { id: string; token: string }[] = [];

  /* health + reads */
  const health = await call("/api/health");
  check("health returns ok", health.status === 200 && health.json?.ok === true, health);
  check("health reports database up", health.json?.database === "up", health.json);

  const categories = await call("/api/categories");
  check(
    "categories tree",
    categories.status === 200 && Array.isArray(categories.json?.categories) && categories.json.categories.length > 0,
    categories.status,
  );

  const listings = await call("/api/listings?page=1&pageSize=4");
  check(
    "listings feed",
    listings.status === 200 && Array.isArray(listings.json?.items) && typeof listings.json?.total === "number",
    listings.status,
  );

  /* security headers */
  const home = await fetch(`${BASE}/`);
  check("home page served", home.status === 200, home.status);
  check("nosniff header present", home.headers.get("x-content-type-options") === "nosniff");
  check("x-powered-by hidden", !home.headers.has("x-powered-by"));

  /* guest identities + tokens */
  const guestA = await call("/api/me", { method: "POST", body: {} });
  check("create guest A", guestA.status === 201 && Boolean(guestA.json?.user?.id) && Boolean(guestA.json?.token), guestA.status);
  const userA = guestA.json.user;
  const tokenA: string = guestA.json.token;

  const meA = await call("/api/me", { token: tokenA });
  check("bearer /api/me returns guest A", meA.status === 200 && meA.json?.user?.id === userA.id, meA.status);

  const badToken = await call("/api/me", { token: `${tokenA}tampered` });
  check("tampered token rejected", badToken.status === 401, badToken.status);

  const mismatch = await call("/api/me", { method: "POST", token: tokenA, body: { id: "someone-else" } });
  check("token holder cannot claim another id", mismatch.status === 403, mismatch.status);

  const guestB = await call("/api/me", { method: "POST", body: {} });
  check("create guest B", guestB.status === 201 && Boolean(guestB.json?.token), guestB.status);
  const userB = guestB.json.user;
  const tokenB: string = guestB.json.token;
  check("new guest identities are distinct", userA.id !== userB.id);

  const guestC = await call("/api/me", { method: "POST", body: {} });
  check("create guest C", guestC.status === 201 && Boolean(guestC.json?.token), guestC.status);
  const tokenC: string = guestC.json.token;

  /* free listing via bearer token: price must be normalized to 0 */
  const createA = await call("/api/listings", {
    method: "POST",
    token: tokenA,
    body: {
      userId: userA.id,
      title: "Smoke free sofa",
      description: "Zu verschenken, guter Zustand, smoke test listing.",
      price: 99,
      currency: "EUR",
      priceType: "free",
      condition: "good",
      categorySlug: "furniture/living-room/sofas",
      city: "Berlin",
      country: "Germany",
      images: [],
      delivery: false,
    },
  });
  check("create listing as guest A", createA.status === 201 && Boolean(createA.json?.listing?.id), createA.json);
  const listingA = createA.json?.listing;
  if (listingA) {
    createdListings.push({ id: listingA.id, token: tokenA });
    check("free listing price normalized to 0", listingA.price === 0, listingA.price);

    const treeFilter = await call("/api/listings?category=furniture&pageSize=48");
    check(
      "parent category filter includes deep descendants",
      treeFilter.status === 200 && treeFilter.json?.items?.some((l: any) => l.id === listingA.id),
      treeFilter.status,
    );
  } else {
    check("free listing created", false, createA.json);
  }

  const spoofCreate = await call("/api/listings", {
    method: "POST",
    token: tokenA,
    body: {
      userId: userB.id,
      title: "Spoofed listing",
      description: "This should never be created or attributed to B.",
      price: 10,
      currency: "EUR",
      priceType: "fixed",
      condition: "good",
      categorySlug: "furniture/living-room/sofas",
      city: "Berlin",
      country: "Germany",
      images: [],
      delivery: false,
    },
  });
  check("cannot create listing in another user's name", spoofCreate.status === 403, spoofCreate.status);

  if (listingA) {
    const patchOther = await call(`/api/listings/${listingA.id}`, {
      method: "PATCH",
      token: tokenB,
      body: { userId: userB.id, title: "Hijacked title" },
    });
    check("other user cannot edit listing", patchOther.status === 403, patchOther.status);

    const patchSwap = await call(`/api/listings/${listingA.id}`, {
      method: "PATCH",
      token: tokenA,
      body: { userId: userA.id, priceType: "swap", price: 50 },
    });
    check(
      "switching to swap normalizes price to 0",
      patchSwap.status === 200 && patchSwap.json?.listing?.price === 0 && patchSwap.json?.listing?.priceType === "swap",
      patchSwap.json?.listing,
    );

    const view = await call(`/api/listings/${listingA.id}/view`, { method: "POST" });
    check("view counter increments", view.status === 200 && view.json?.views >= 1, view.json);
  }

  /* uploads */
  const pngForm = new FormData();
  pngForm.append("images", new File([PNG_BYTES], "pixel.png", { type: "image/png" }));
  const upload = await call("/api/uploads", { method: "POST", form: pngForm });
  check("upload image returns URL", upload.status === 201 && upload.json?.urls?.length === 1, upload.json);
  const uploadUrl: string | undefined = upload.json?.urls?.[0];
  if (uploadUrl) {
    const img = await fetch(uploadUrl);
    const imgBytes = new Uint8Array(await img.arrayBuffer());
    check("uploaded image is served", img.status === 200, img.status);
    check("uploaded image keeps content type", img.headers.get("content-type") === "image/png");
    check("uploaded image has nosniff", img.headers.get("x-content-type-options") === "nosniff");
    check("uploaded image bytes match", imgBytes.length === PNG_BYTES.length);
  }

  const textForm = new FormData();
  textForm.append("images", new File(["<svg></svg>"], "evil.png", { type: "image/png" }));
  const badUpload = await call("/api/uploads", { method: "POST", form: textForm });
  check("non-image upload rejected", badUpload.status === 415, badUpload.status);

  /* favorites: bearer (native) and claimed id (legacy web guest) */
  if (listingA) {
    const favOn = await call("/api/favorites", { method: "POST", token: tokenA, body: { userId: userA.id, listingId: listingA.id } });
    check("favorite toggle on", favOn.status === 200 && favOn.json?.favorited === true, favOn.json);
    const favList = await call(`/api/favorites?userId=${userA.id}`, { token: tokenA });
    check("favorites list contains listing", favList.status === 200 && favList.json?.items?.some((l: any) => l.id === listingA.id), favList.status);
    const favOff = await call("/api/favorites", { method: "POST", token: tokenA, body: { userId: userA.id, listingId: listingA.id } });
    check("favorite toggle off", favOff.status === 200 && favOff.json?.favorited === false, favOff.json);

    const legacyFav = await call("/api/favorites", { method: "POST", body: { userId: userB.id, listingId: listingA.id } });
    check("legacy guest favorite still works", legacyFav.status === 200 && legacyFav.json?.favorited === true, legacyFav.json);
    await call("/api/favorites", { method: "POST", body: { userId: userB.id, listingId: listingA.id } });
  }

  /* chat between guest A (buyer) and guest B (seller) */
  const createB = await call("/api/listings", {
    method: "POST",
    token: tokenB,
    body: {
      userId: userB.id,
      title: "Smoke fixed bike",
      description: "A used bike in good condition for the smoke test.",
      price: 120,
      currency: "EUR",
      priceType: "fixed",
      condition: "used",
      categorySlug: "vehicles/bicycles",
      city: "Berlin",
      country: "Germany",
      images: [],
      delivery: true,
    },
  });
  const listingB = createB.status === 201 ? createB.json?.listing : null;
  check("create listing as guest B", Boolean(listingB) && listingB.price === 120, createB.json);
  if (listingB) {
    createdListings.push({ id: listingB.id, token: tokenB });
    const ownChat = await call("/api/conversations", {
      method: "POST",
      token: tokenB,
      body: { listingId: listingB.id, buyerId: userB.id },
    });
    check("cannot open chat on own listing", ownChat.status === 400, ownChat.status);

    const start = await call("/api/conversations", {
      method: "POST",
      token: tokenA,
      body: { listingId: listingB.id, buyerId: userA.id },
    });
    check("start conversation", start.status === 200 && Boolean(start.json?.conversationId), start.json);
    const convId = start.json?.conversationId;
    if (convId) {
      const send = await call(`/api/conversations/${convId}/messages`, {
        method: "POST",
        token: tokenA,
        body: { senderId: userA.id, content: "Ist das Fahrrad noch da?" },
      });
      check("send message", send.status === 201 && send.json?.message?.content === "Ist das Fahrrad noch da?", send.json);

      const intruder = await call(`/api/conversations/${convId}`, { token: tokenC });
      check("non-participant cannot read chat", intruder.status === 403, intruder.status);

      const intruderSend = await call(`/api/conversations/${convId}/messages`, {
        method: "POST",
        token: tokenB,
        body: { senderId: userA.id, content: "spoofed sender" },
      });
      check("token holder cannot send as another user", intruderSend.status === 403, intruderSend.status);

      const thread = await call(`/api/conversations/${convId}?viewerId=${userA.id}`, { token: tokenA });
      check("thread contains sent message", thread.status === 200 && thread.json?.messages?.length >= 1, thread.status);

      const inbox = await call(`/api/conversations?userId=${userB.id}`, { token: tokenB });
      check("seller inbox lists conversation", inbox.status === 200 && inbox.json?.items?.some((c: any) => c.id === convId), inbox.status);
    }
  }

  /* cleanup */
  for (const item of createdListings) {
    const del = await call(`/api/listings/${item.id}?userId=`, {
      method: "DELETE",
      token: item.token,
    });
    check(`delete listing ${item.id.slice(0, 6)}…`, del.status === 200 && del.json?.ok === true, del.status);
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  console.error("Smoke test crashed:", error);
  process.exit(1);
});
