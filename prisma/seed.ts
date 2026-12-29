/**
 * Seed the marketplace demo database.
 * Run: bun prisma/seed.ts
 */
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "fs";
import { join } from "path";
import { ALL_CATEGORY_NODES, listingCategorySlug } from "../src/lib/category-tree";

const db = new PrismaClient();

type Theme = keyof typeof THEME_KEYS;
const THEME_KEYS = {
  iphone: true, macbook: true, roadbike: true, mountainbike: true,
  sideboard: true, sofa: true, guitar: true, stroller: true,
  jacket: true, tv: true, car: true, espresso: true, plant: true, sneakers: true,
};

function images(theme: string, count = 2): string[] {
  const pool = (seedImages as Record<string, string[]>)[theme] ?? [];
  return pool.slice(0, Math.max(1, Math.min(count, pool.length)));
}

const seedImages = JSON.parse(
  readFileSync(join(process.cwd(), "seed-images.json"), "utf-8"),
) as Record<Theme, string[]>;

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000);

const SELLERS = [
  { name: "Lena Hoffmann", city: "Berlin", country: "Germany", email: "lena@demo.global" },
  { name: "Tom Becker", city: "Munich", country: "Germany", email: "tom@demo.global" },
  { name: "Sophie Laurent", city: "Paris", country: "France", email: "sophie@demo.global" },
  { name: "Jack Turner", city: "London", country: "United Kingdom", email: "jack@demo.global" },
  { name: "Emma Clarke", city: "Manchester", country: "United Kingdom", email: "emma@demo.global" },
  { name: "Marco Rossi", city: "Milan", country: "Italy", email: "marco@demo.global" },
  { name: "Anna de Vries", city: "Amsterdam", country: "Netherlands", email: "anna@demo.global" },
  { name: "Carlos Silva", city: "Lisbon", country: "Portugal", email: "carlos@demo.global" },
  { name: "Mike Johnson", city: "New York", country: "United States", email: "mike@demo.global" },
  { name: "Sarah Williams", city: "Los Angeles", country: "United States", email: "sarah@demo.global" },
  { name: "David Chen", city: "Singapore", country: "Singapore", email: "david@demo.global" },
  { name: "Yuki Tanaka", city: "Tokyo", country: "Japan", email: "yuki@demo.global" },
  { name: "Stefan Koch", city: "Vienna", country: "Austria", email: "stefan@demo.global" },
  { name: "Isabel Moore", city: "Dublin", country: "Ireland", email: "isabel@demo.global" },
  // Middle East (core audience)
  { name: "Ahmad Al-Khatib", city: "Damascus", country: "Syria", email: "ahmad@demo.global" },
  { name: "Rania Haddad", city: "Aleppo", country: "Syria", email: "rania@demo.global" },
  { name: "Noor Sabbagh", city: "Latakia", country: "Syria", email: "noor@demo.global" },
  { name: "Fadi Khoury", city: "Beirut", country: "Lebanon", email: "fadi@demo.global" },
  { name: "Layla Mansour", city: "Amman", country: "Jordan", email: "layla@demo.global" },
  { name: "Omar Al-Baghdadi", city: "Baghdad", country: "Iraq", email: "omar@demo.global" },
  { name: "Mona Farouk", city: "Cairo", country: "Egypt", email: "mona@demo.global" },
  { name: "Emre Yilmaz", city: "Istanbul", country: "Turkey", email: "emre@demo.global" },
  { name: "Fatima Al-Sayed", city: "Dubai", country: "United Arab Emirates", email: "fatima@demo.global" },
  { name: "Khalid Al-Otaibi", city: "Riyadh", country: "Saudi Arabia", email: "khalid@demo.global" },
  { name: "Nasser Al-Thani", city: "Doha", country: "Qatar", email: "nasser@demo.global" },
  { name: "Huda Al-Rashid", city: "Kuwait City", country: "Kuwait", email: "huda@demo.global" },
  { name: "Tariq Al-Ansi", city: "Sanaa", country: "Yemen", email: "tariq@demo.global" },
  { name: "Salim Al-Balushi", city: "Muscat", country: "Oman", email: "salim@demo.global" },
  // Rest of the world
  { name: "James O'Connor", city: "Chicago", country: "United States", email: "james@demo.global" },
  { name: "Priya Sharma", city: "Mumbai", country: "India", email: "priya@demo.global" },
  { name: "Olivia Bennett", city: "Sydney", country: "Australia", email: "olivia@demo.global" },
  { name: "Youssef Benali", city: "Casablanca", country: "Morocco", email: "youssef@demo.global" },
  { name: "Chinedu Okonkwo", city: "Lagos", country: "Nigeria", email: "chinedu@demo.global" },
];

interface SeedListing {
  title: string;
  description: string;
  price: number;
  currency: "EUR" | "USD" | "GBP";
  priceType: "fixed" | "negotiable" | "free" | "swap";
  condition: "new" | "like_new" | "good" | "used";
  category: string;
  seller: string; // seller name
  city: string;
  country: string;
  theme: string;
  featured?: boolean;
  delivery?: boolean;
  hours: number;
  views: number;
}

const LISTINGS: SeedListing[] = [
  {
    title: "iPhone 14 Pro 256GB Deep Purple - like new",
    description:
      "Selling my iPhone 14 Pro, 256GB in Deep Purple. Battery health 94%, always used with case and tempered glass. No scratches, no dents. Includes original box, unused cable and a spare case. Pickup in Prenzlauer Berg, shipping within Germany possible.",
    price: 689, currency: "EUR", priceType: "negotiable", condition: "like_new",
    category: "electronics", seller: "Lena Hoffmann", city: "Berlin", country: "Germany",
    theme: "iphone", featured: true, delivery: true, hours: 3, views: 412,
  },
  {
    title: "iPhone 14 Pro 128GB, unlocked, 89% battery",
    description:
      "Unlocked iPhone 14 Pro in graphite. Small mark on the bottom edge (see photo), screen perfect. Comes with box and brand new screen protector already applied. Cash on collection or bank transfer.",
    price: 549, currency: "GBP", priceType: "fixed", condition: "good",
    category: "electronics", seller: "Jack Turner", city: "London", country: "United Kingdom",
    theme: "iphone", hours: 20, views: 233,
  },
  {
    title: "MacBook Air M2 2022, 8GB/256GB Midnight",
    description:
      "Barely used MacBook Air M2 - bought for university, mostly stayed on the desk. 32 charge cycles. Includes original charger and a hard shell. AppleCare until next spring. Pickup or insured shipping.",
    price: 899, currency: "EUR", priceType: "negotiable", condition: "like_new",
    category: "computers", seller: "Anna de Vries", city: "Amsterdam", country: "Netherlands",
    theme: "macbook", featured: true, delivery: true, hours: 7, views: 356,
  },
  {
    title: "MacBook Pro 14\" M1 Pro, 16GB/512GB",
    description:
      "Great machine for photo and video editing. Apple Silicon M1 Pro runs cool and silent. 89% battery health. Includes original box and 96W charger. Reasonable offers considered.",
    price: 1150, currency: "USD", priceType: "negotiable", condition: "good",
    category: "computers", seller: "Mike Johnson", city: "New York", country: "United States",
    theme: "macbook", hours: 30, views: 198,
  },
  {
    title: "Vitus 979 vintage steel road bike, 56cm",
    description:
      "Classic French steel road bike from the 80s, freshly serviced: new cables, new bar tape, wheels trued. Original Simplex groupset, Mavic wheels. Frame has honest patina, mechanically perfect. A beautiful rider, not a shelf queen.",
    price: 480, currency: "EUR", priceType: "fixed", condition: "good",
    category: "bicycles", seller: "Sophie Laurent", city: "Paris", country: "France",
    theme: "roadbike", featured: true, hours: 12, views: 521,
  },
  {
    title: "Cube Stereo 120 MTB, size M, 29\"",
    description:
      "Full suspension trail bike, ridden two seasons. RockShox fork serviced this spring, new brake pads, new chain. Few cosmetic scratches on the crank. Size M fits 170-182cm.",
    price: 1250, currency: "EUR", priceType: "negotiable", condition: "good",
    category: "bicycles", seller: "Tom Becker", city: "Munich", country: "Germany",
    theme: "mountainbike", hours: 26, views: 289,
  },
  {
    title: "Trek Marlin 7 hybrid bike, tuned",
    description:
      "Reliable hybrid for commuting and light trails. Recently tuned at the local shop. New saddle. Frame size L. Pickup only in the Seattle area, test ride welcome.",
    price: 520, currency: "USD", priceType: "fixed", condition: "good",
    category: "bicycles", seller: "Sarah Williams", city: "Los Angeles", country: "United States",
    theme: "mountainbike", hours: 44, views: 141,
  },
  {
    title: "Danish teak sideboard by Bramin, 1960s",
    description:
      "Authentic mid-century teak sideboard by Bramin (Denmark). Two sliding doors, five drawers, adjustable shelf. Restored with oil, photos show true color. A statement piece for the living room. Help with carrying available.",
    price: 340, currency: "EUR", priceType: "negotiable", condition: "good",
    category: "furniture", seller: "Lena Hoffmann", city: "Berlin", country: "Germany",
    theme: "sideboard", featured: true, hours: 9, views: 468,
  },
  {
    title: "3-seater sofa, dark gray fabric",
    description:
      "Comfortable three-seater from a smoke-free and pet-free home. Received covers, washed last week. Dimensions: 220 x 95 cm. Only selling because I am moving abroad. Pickup in Vienna by end of month.",
    price: 220, currency: "EUR", priceType: "negotiable", condition: "good",
    category: "furniture", seller: "Stefan Koch", city: "Vienna", country: "Austria",
    theme: "sofa", hours: 18, views: 176,
  },
  {
    title: "Two-seater sofa, light gray, hardly used",
    description:
      "Bought 14 months ago, used in a guest room. Like new. Fabric is stain-resistant weave. Collection from N1 or delivery possible within London for a small fee.",
    price: 180, currency: "GBP", priceType: "fixed", condition: "like_new",
    category: "furniture", seller: "Emma Clarke", city: "Manchester", country: "United Kingdom",
    theme: "sofa", hours: 52, views: 122,
  },
  {
    title: "Taylor 214ce acoustic-electric guitar + case",
    description:
      "Taylor 214ce grand auditorium with ES2 electronics. Warm, balanced tone, low action. Includes Taylor hard case and spare set of strings. Perfect for gigging or the living room.",
    price: 780, currency: "USD", priceType: "negotiable", condition: "like_new",
    category: "music", seller: "David Chen", city: "Singapore", country: "Singapore",
    theme: "guitar", featured: true, delivery: true, hours: 5, views: 267,
  },
  {
    title: "Bugaboo Fox 3 complete stroller",
    description:
      "Complete Fox 3 set: carrycot, seat unit, rain cover, cup holder. Used for one child, 18 months. Everything works smoothly, fabrics washed. New price over 1000. Collection preferred.",
    price: 450, currency: "EUR", priceType: "negotiable", condition: "good",
    category: "baby", seller: "Lena Hoffmann", city: "Berlin", country: "Germany",
    theme: "stroller", hours: 34, views: 208,
  },
  {
    title: "The North Face Nuptse 700 jacket, size M",
    description:
      "Classic Nuptse in black, winter 2023 model. Worn one season, no holes or stains. Warm and packable. Shipping within the US included.",
    price: 160, currency: "USD", priceType: "fixed", condition: "good",
    category: "fashion", seller: "Mike Johnson", city: "New York", country: "United States",
    theme: "jacket", delivery: true, hours: 15, views: 187,
  },
  {
    title: "Barbour Beaufort wax jacket, olive, C38",
    description:
      "Genuine Barbour Beaufort in olive wax, classic fit. Recently re-waxed by Barbour, ready for years of rain. A couple of honest creases, lining intact. From a country estate sale.",
    price: 120, currency: "GBP", priceType: "fixed", condition: "good",
    category: "fashion", seller: "Emma Clarke", city: "Manchester", country: "United Kingdom",
    theme: "jacket", hours: 40, views: 96,
  },
  {
    title: "LG OLED C2 55\" - perfect panel",
    description:
      "Selling my beloved OLED C2 because I upgraded to a bigger panel. No burn-in, panel flawless, ~4000 hours. Includes remote, original stand, and wall mount bracket. Demo welcome.",
    price: 620, currency: "EUR", priceType: "negotiable", condition: "good",
    category: "electronics", seller: "Anna de Vries", city: "Amsterdam", country: "Netherlands",
    theme: "tv", delivery: true, hours: 22, views: 311,
  },
  {
    title: "Samsung QLED 65\" Q80B with wall mount",
    description:
      "Bright 65\" QLED, great for sports and bright rooms. Includes slim wall mount (already attached) and original remote. Moving sale - must go this week.",
    price: 700, currency: "USD", priceType: "negotiable", condition: "good",
    category: "electronics", seller: "Sarah Williams", city: "Los Angeles", country: "United States",
    theme: "tv", hours: 28, views: 154,
  },
  {
    title: "VW Golf 8 1.5 TSI Life, 45,600 km",
    description:
      "First owner, full service history at VW. 1.5 TSI 130 PS, 6-speed manual. Accident-free, two keys, winter wheels included. TÜV until 08/2027. LED plus, App-Connect, adaptive cruise. Inspection welcome at any workshop.",
    price: 17900, currency: "EUR", priceType: "fixed", condition: "good",
    category: "vehicles", seller: "Tom Becker", city: "Munich", country: "Germany",
    theme: "car", featured: true, hours: 48, views: 834,
  },
  {
    title: "Toyota Corolla Hybrid, 2020, one owner",
    description:
      "Reliable Corolla hybrid with 52,000 miles, full Toyota dealer history. New tyres all round last month. Hybrid battery in perfect health. Great commuter, 55+ mpg.",
    price: 15400, currency: "USD", priceType: "fixed", condition: "good",
    category: "vehicles", seller: "Yuki Tanaka", city: "Tokyo", country: "Japan",
    theme: "car", hours: 60, views: 402,
  },
  {
    title: "Sage Barista Express espresso machine BES875",
    description:
      "The classic all-in-one bean-to-cup machine. Descaled regularly, new group gasket fitted. Makes proper microfoam after a little practice. Includes milk jug and tamper. Collection from Didsbury.",
    price: 280, currency: "GBP", priceType: "negotiable", condition: "good",
    category: "home", seller: "Emma Clarke", city: "Manchester", country: "United Kingdom",
    theme: "espresso", hours: 36, views: 219,
  },
  {
    title: "De'Longhi Magnifica S bean-to-cup",
    description:
      "Automatic coffee machine, works perfectly. Brews espresso and long coffee, adjustable grinder. Selling because I received a new one as a gift. Deep-cleaned, ready to use.",
    price: 190, currency: "EUR", priceType: "fixed", condition: "good",
    category: "home", seller: "Marco Rossi", city: "Milan", country: "Italy",
    theme: "espresso", delivery: true, hours: 55, views: 132,
  },
  {
    title: "Monstera deliciosa XXL, 170cm tall",
    description:
      "Huge, healthy Monstera with fenestrated leaves on every stem. Grown in bright indirect light. Pot included. Bring a friend - it is heavy! Pickup in Gracia.",
    price: 65, currency: "EUR", priceType: "fixed", condition: "good",
    category: "home", seller: "Carlos Silva", city: "Lisbon", country: "Portugal",
    theme: "plant", hours: 11, views: 148,
  },
  {
    title: "Variegated Monstera Albo, rooted cutting",
    description:
      "Rooted Albo cutting with two leaves, strong variegation. Grown under grow lights in a pet-free home. Local pickup or express shipping with heat pack.",
    price: 240, currency: "USD", priceType: "negotiable", condition: "new",
    category: "home", seller: "Sarah Williams", city: "Los Angeles", country: "United States",
    theme: "plant", delivery: true, hours: 31, views: 176,
  },
  {
    title: "Nike Pegasus 41, US 11, worn once",
    description:
      "Bought the wrong size online - worn once on a treadmill. Basically new. Original box included. ReactX foam, great daily trainer.",
    price: 85, currency: "EUR", priceType: "fixed", condition: "like_new",
    category: "sports", seller: "Stefan Koch", city: "Vienna", country: "Austria",
    theme: "sneakers", delivery: true, hours: 6, views: 121,
  },
  {
    title: "Adidas Ultraboost Light, US 10.5",
    description:
      "Lightly used Ultraboost Light, maybe 40 km total. Cleaned and deodorized. Comes with original box. Meetup at MRT possible.",
    price: 95, currency: "USD", priceType: "negotiable", condition: "good",
    category: "sports", seller: "David Chen", city: "Singapore", country: "Singapore",
    theme: "sneakers", hours: 25, views: 88,
  },
  {
    title: "Sony A7 III full-frame camera + 28-70mm",
    description:
      "Legendary all-round full-frame camera. Shutter count ~18k. Two original batteries, dual charger, strap, and the 28-70 kit lens. Sensor professionally cleaned. Perfect entry into full-frame photography.",
    price: 1090, currency: "EUR", priceType: "negotiable", condition: "good",
    category: "electronics", seller: "Marco Rossi", city: "Milan", country: "Italy",
    theme: "macbook", hours: 16, views: 294,
  },
  {
    title: "KitchenAid Artisan stand mixer, empire red",
    description:
      "The iconic Artisan mixer in empire red. Used mainly for weekend baking, bowl and three attachments included (hook, whisk, beater). Runs like new. Heavy - pickup strongly preferred.",
    price: 310, currency: "EUR", priceType: "negotiable", condition: "good",
    category: "home", seller: "Isabel Moore", city: "Dublin", country: "Ireland",
    theme: "espresso", hours: 41, views: 167,
  },
  {
    title: "Kids balance bike + helmet bundle",
    description:
      "Lightweight aluminum balance bike (2-5 years) with matching helmet and knee pads. Few scratches from normal use. Both kids loved it. From a smoke-free home.",
    price: 55, currency: "GBP", priceType: "fixed", condition: "good",
    category: "baby", seller: "Jack Turner", city: "London", country: "United Kingdom",
    theme: "stroller", hours: 33, views: 74,
  },
  {
    title: "Moving out - free moving boxes & bubble wrap",
    description:
      "Around 25 sturdy moving boxes in various sizes plus two rolls of bubble wrap. Free if collected this weekend from Prenzlauer Berg. First come, first served.",
    price: 0, currency: "EUR", priceType: "free", condition: "used",
    category: "free", seller: "Lena Hoffmann", city: "Berlin", country: "Germany",
    theme: "sideboard", hours: 2, views: 96,
  },
  {
    title: "Vintage vinyl records - swap for bike parts",
    description:
      "Around 40 rock and jazz LPs from the 70s-90s, all playable, sleeves rated VG+. Looking to swap for road bike components (wheels, groupset). Send me your offer!",
    price: 0, currency: "EUR", priceType: "swap", condition: "used",
    category: "free", seller: "Sophie Laurent", city: "Paris", country: "France",
    theme: "guitar", hours: 65, views: 133,
  },

  /* ---------------------- Middle East listings ---------------------- */
  {
    title: "iPhone 11 64GB, battery 87%, clean unit",
    description:
      "iPhone 11 in black, 64GB. Battery health 87%, screen and body clean, small mark on the frame corner (see photo). Face ID works perfectly. Factory unlocked, works with all networks. Cash on pickup in Mazzeh.",
    price: 175, currency: "USD", priceType: "negotiable", condition: "good",
    category: "electronics", seller: "Ahmad Al-Khatib", city: "Damascus", country: "Syria",
    theme: "iphone", hours: 4, views: 226,
  },
  {
    title: "Kia Cerato 2013, 1.6L, 148,000 km",
    description:
      "Well kept Cerato, garaged in winter. Engine and gearbox perfect, new tyres and battery this year. Air conditioning cold. Papers complete and ready for transfer. Inspection welcome near any mechanic in Damascus.",
    price: 7800, currency: "USD", priceType: "negotiable", condition: "good",
    category: "vehicles", seller: "Ahmad Al-Khatib", city: "Damascus", country: "Syria",
    theme: "car", hours: 38, views: 512,
  },
  {
    title: "LG 43-inch Smart TV, barely used",
    description:
      "43-inch LG smart TV, bought last year and barely watched. Full HD, WiFi, all apps working. Includes remote and original stand. Reason for selling: received a bigger one as a gift.",
    price: 135, currency: "USD", priceType: "fixed", condition: "like_new",
    category: "electronics", seller: "Ahmad Al-Khatib", city: "Damascus", country: "Syria",
    theme: "tv", delivery: true, hours: 52, views: 148,
  },
  {
    title: "Italian espresso machine + grinder",
    description:
      "Compact espresso machine with steam wand for cappuccino. Descaled regularly - pulls a proper shot. Includes portafilter, single and double baskets. Perfect for the morning roumie.",
    price: 85, currency: "USD", priceType: "negotiable", condition: "good",
    category: "home", seller: "Ahmad Al-Khatib", city: "Damascus", country: "Syria",
    theme: "espresso", hours: 66, views: 91,
  },
  {
    title: "Modern sofa set, beige fabric, 3+2+1",
    description:
      "Living room sofa set: three-seater, two-seater and armchair in beige stain-resistant fabric. Bought two years ago, from a clean non-smoking home. Only selling because we are furnishing a new apartment. Pickup from Aleppo city center.",
    price: 250, currency: "USD", priceType: "negotiable", condition: "good",
    category: "furniture", seller: "Rania Haddad", city: "Aleppo", country: "Syria",
    theme: "sofa", hours: 8, views: 173,
  },
  {
    title: "iPhone XR 128GB, unlocked, 90% battery",
    description:
      "iPhone XR in white, 128GB. Battery health 90%, no scratches on screen, tiny dent on the frame (photo 3). Comes with a new case and charging cable. Unlocked, works with Syriatel and MTN.",
    price: 145, currency: "USD", priceType: "fixed", condition: "good",
    category: "electronics", seller: "Rania Haddad", city: "Aleppo", country: "Syria",
    theme: "iphone", hours: 27, views: 204,
  },
  {
    title: "Chicco baby stroller, folds one hand",
    description:
      "Lightweight Chicco stroller, suitable from 6 months to 3 years. One-hand fold, fits in a small car trunk. Wheels and brakes perfect, seat washed yesterday. From a pet-free home.",
    price: 55, currency: "USD", priceType: "negotiable", condition: "good",
    category: "baby", seller: "Rania Haddad", city: "Aleppo", country: "Syria",
    theme: "stroller", hours: 45, views: 87,
  },
  {
    title: "Free baby clothes bundle, 12-24 months",
    description:
      "A big bag of baby clothes for 12-24 months, all washed and folded - many pieces almost unused because kids grow so fast. Free for whoever can collect from Al-Sukkari this week.",
    price: 0, currency: "USD", priceType: "free", condition: "used",
    category: "free", seller: "Rania Haddad", city: "Aleppo", country: "Syria",
    theme: "jacket", hours: 3, views: 112,
  },
  {
    title: "Vintage Peugeot road bike, 58cm frame",
    description:
      "Classic steel Peugeot road bike, recently serviced: new cables, new saddle, wheels trued. Rides beautifully along the Latakia corniche. Honest patina on the paint, mechanically solid.",
    price: 110, currency: "USD", priceType: "fixed", condition: "good",
    category: "bicycles", seller: "Noor Sabbagh", city: "Latakia", country: "Syria",
    theme: "roadbike", hours: 14, views: 129,
  },
  {
    title: "Yamaha F310 acoustic guitar + gig bag",
    description:
      "The classic beginner acoustic - full size, warm tone, easy action. Few small scratches, frets in great shape. Includes padded gig bag, capo and spare picks. Perfect first guitar.",
    price: 80, currency: "USD", priceType: "negotiable", condition: "good",
    category: "music", seller: "Noor Sabbagh", city: "Latakia", country: "Syria",
    theme: "guitar", hours: 33, views: 76,
  },
  {
    title: "Winter puffer jacket, size L, warm",
    description:
      "Thick winter puffer jacket in navy, size L, worn two seasons. Zip and all pockets work, no tears, freshly washed. Warm enough for the coldest coastal nights.",
    price: 22, currency: "USD", priceType: "fixed", condition: "good",
    category: "fashion", seller: "Noor Sabbagh", city: "Latakia", country: "Syria",
    theme: "jacket", hours: 57, views: 64,
  },
  {
    title: "MacBook Pro 13\" 2019, 8GB/256GB",
    description:
      "MacBook Pro 13-inch (two Thunderbolt ports), Intel i5. 92% battery health, cycle count 210. Great for study and light editing. Includes original charger. Cash or Whish transfer. Pickup in Verdun or meet downtown.",
    price: 620, currency: "USD", priceType: "negotiable", condition: "good",
    category: "computers", seller: "Fadi Khoury", city: "Beirut", country: "Lebanon",
    theme: "macbook", hours: 6, views: 318,
  },
  {
    title: "De'Longhi Dedica espresso machine EC685",
    description:
      "Slim stainless espresso machine, perfect for a small Beirut kitchen. Descaled regularly, steam wand works great for flat whites. Includes tamper and two cups. Selling because I upgraded to a dual boiler.",
    price: 140, currency: "USD", priceType: "negotiable", condition: "good",
    category: "home", seller: "Fadi Khoury", city: "Beirut", country: "Lebanon",
    theme: "espresso", delivery: true, hours: 24, views: 142,
  },
  {
    title: "Nike Air Force 1 '07, US 10, like new",
    description:
      "All-white Air Force 1, worn maybe five times, too big for me. US 10. Cleaned, original box included. Meetup in Hamra, Sasine or Jemmayzeh.",
    price: 90, currency: "USD", priceType: "fixed", condition: "like_new",
    category: "sports", seller: "Fadi Khoury", city: "Beirut", country: "Lebanon",
    theme: "sneakers", hours: 41, views: 105,
  },
  {
    title: "iPhone 13 128GB Midnight, battery 94%",
    description:
      "iPhone 13 in Midnight, 128GB, bought from an authorized reseller. Battery health 94%, no scratches, always used with case and glass. Includes box and original cable. Factory unlocked. Pickup in Abdoun, test everything on the spot.",
    price: 425, currency: "USD", priceType: "negotiable", condition: "like_new",
    category: "electronics", seller: "Layla Mansour", city: "Amman", country: "Jordan",
    theme: "iphone", featured: true, delivery: true, hours: 5, views: 387,
  },
  {
    title: "Graco Modes 3-in-1 stroller + car seat",
    description:
      "Full travel system: stroller, infant car seat and base. Used for one child, everything clicks and folds smoothly, fabrics machine washed. New price was over 300. Collection from Amman, delivery within the city possible.",
    price: 95, currency: "USD", priceType: "negotiable", condition: "good",
    category: "baby", seller: "Layla Mansour", city: "Amman", country: "Jordan",
    theme: "stroller", delivery: true, hours: 29, views: 118,
  },
  {
    title: "Solid walnut sideboard, handcrafted",
    description:
      "Beautiful handcrafted walnut sideboard, two doors and three drawers, dove-tail joints. Made by a local carpenter, cost much more new. A few light surface marks (photos). Heavy and solid - bring help.",
    price: 185, currency: "USD", priceType: "negotiable", condition: "good",
    category: "furniture", seller: "Layla Mansour", city: "Amman", country: "Jordan",
    theme: "sideboard", hours: 47, views: 156,
  },
  {
    title: "Toyota Hilux 2015 double cab, 145,000 km",
    description:
      "Legendary Hilux double cab, 2.7L petrol, manual. One owner, accident-free, full service papers. New tyres, new suspension bushes. AC ice cold. Ready for any road in Iraq. Serious buyers only.",
    price: 19500, currency: "USD", priceType: "fixed", condition: "good",
    category: "vehicles", seller: "Omar Al-Baghdadi", city: "Baghdad", country: "Iraq",
    theme: "car", featured: true, hours: 10, views: 743,
  },
  {
    title: "LG 55-inch 4K UHD Smart TV",
    description:
      "55-inch LG 4K smart TV, great picture, used about a year. No dead pixels, no lines. Includes wall bracket and remote. Selling because of moving. Pickup from Karrada.",
    price: 320, currency: "USD", priceType: "negotiable", condition: "good",
    category: "electronics", seller: "Omar Al-Baghdadi", city: "Baghdad", country: "Iraq",
    theme: "tv", hours: 35, views: 221,
  },
  {
    title: "MacBook Air 2017, 8GB/256GB SSD",
    description:
      "The indestructible classic MacBook Air. Battery replaced last year, holds a full day. Perfect for university and office work. Comes with charger and sleeve. Testing welcome before buying.",
    price: 330, currency: "USD", priceType: "fixed", condition: "good",
    category: "computers", seller: "Omar Al-Baghdadi", city: "Baghdad", country: "Iraq",
    theme: "macbook", hours: 58, views: 187,
  },
  {
    title: "iPhone 12 64GB, Purple, battery 88%",
    description:
      "iPhone 12 in purple, 64GB. Battery health 88%, screen flawless, frame has a small scratch near the charging port. Unlocked, works with Vodafone and Orange. Box included. Cash on pickup in Nasr City.",
    price: 300, currency: "USD", priceType: "negotiable", condition: "good",
    category: "electronics", seller: "Mona Farouk", city: "Cairo", country: "Egypt",
    theme: "iphone", hours: 7, views: 265,
  },
  {
    title: "L-shaped sofa, beige, fits 6 people",
    description:
      "Corner sofa in beige linen fabric with two cushions. Used for one year in a guest majlis. Solid frame, no sagging, professionally cleaned last month. Dimensions 260 x 180 cm. Delivery can be arranged in Cairo.",
    price: 215, currency: "USD", priceType: "negotiable", condition: "good",
    category: "furniture", seller: "Mona Farouk", city: "Cairo", country: "Egypt",
    theme: "sofa", hours: 31, views: 134,
  },
  {
    title: "Monstera deliciosa, 120cm, healthy",
    description:
      "Beautiful monstera with big fenestrated leaves, about 120cm tall. Grown on my balcony in bright shade. Comes in a plastic nursery pot. Bring a bag or a friend - it is heavy.",
    price: 18, currency: "USD", priceType: "fixed", condition: "good",
    category: "home", seller: "Mona Farouk", city: "Cairo", country: "Egypt",
    theme: "plant", hours: 49, views: 97,
  },
  {
    title: "Bianchi Via Nirone 7 road bike, 55cm",
    description:
      "Alloy Bianchi with carbon fork, Shimano 105 groupset. Recently serviced, new bar tape and brake pads. Fast and comfortable on the Kadikoy coastal road. Size 55cm fits 172-180cm. Test ride with deposit.",
    price: 640, currency: "USD", priceType: "negotiable", condition: "good",
    category: "bicycles", seller: "Emre Yilmaz", city: "Istanbul", country: "Turkey",
    theme: "roadbike", hours: 13, views: 344,
  },
  {
    title: "Fender Player Stratocaster, Sunburst",
    description:
      "Mexican-made Player Stratocaster in 3-tone sunburst. All original, single owner, gigged twice. Great neck, no fret wear. Includes Fender gig bag. Trade possible for a Telecaster plus cash.",
    price: 525, currency: "USD", priceType: "negotiable", condition: "like_new",
    category: "music", seller: "Emre Yilmaz", city: "Istanbul", country: "Turkey",
    theme: "guitar", featured: true, hours: 21, views: 271,
  },
  {
    title: "The North Face winter jacket, size M",
    description:
      "Genuine The North Face insulated jacket, black, size M. Bought last winter, worn a handful of times. All zips perfect, no stains. Warmer than anything else I own - selling because it is too warm for Istanbul.",
    price: 78, currency: "USD", priceType: "fixed", condition: "like_new",
    category: "fashion", seller: "Emre Yilmaz", city: "Istanbul", country: "Turkey",
    theme: "jacket", hours: 43, views: 158,
  },
  {
    title: "iPhone 15 Pro 256GB Natural Titanium",
    description:
      "Latest iPhone 15 Pro, 256GB in Natural Titanium, UAE warranty until next year. Battery 100%, complete with box and unused accessories. AppleCare available. Meet at the Marina or deliver anywhere in Dubai.",
    price: 975, currency: "USD", priceType: "negotiable", condition: "like_new",
    category: "electronics", seller: "Fatima Al-Sayed", city: "Dubai", country: "United Arab Emirates",
    theme: "iphone", featured: true, delivery: true, hours: 2, views: 654,
  },
  {
    title: "Boucle 3-seater sofa, cream, 1 year old",
    description:
      "Trendy boucle three-seater in cream, bought from a Jumeirah showroom last year. Professionally cleaned, no stains or pets. Only selling because of relocation. Pickup from Dubai Marina, can help with moving.",
    price: 340, currency: "USD", priceType: "negotiable", condition: "good",
    category: "furniture", seller: "Fatima Al-Sayed", city: "Dubai", country: "United Arab Emirates",
    theme: "sofa", hours: 19, views: 232,
  },
  {
    title: "Babyzen YOYO2 stroller, cabin size",
    description:
      "YOYO2 with newborn pack and 6+ seat - the stroller that fits in an airplane overhead bin. Used for one child, folds in a second, all fabrics washed. Essential for Dubai flights and malls. Delivery available.",
    price: 385, currency: "USD", priceType: "negotiable", condition: "good",
    category: "baby", seller: "Fatima Al-Sayed", city: "Dubai", country: "United Arab Emirates",
    theme: "stroller", delivery: true, hours: 36, views: 176,
  },
  {
    title: "Breville Barista Pro espresso machine",
    description:
      "Cafe-grade home machine with built-in conical grinder and fast heat-up. Descaled and serviced, new group gasket. Pulls perfect shots with proper microfoam. Includes milk jug and tamper.",
    price: 395, currency: "USD", priceType: "negotiable", condition: "good",
    category: "home", seller: "Fatima Al-Sayed", city: "Dubai", country: "United Arab Emirates",
    theme: "espresso", delivery: true, hours: 53, views: 198,
  },
  {
    title: "Toyota Camry 2020 GLE, 62,000 km",
    description:
      "Camry GLE 2.5L, agency maintained, full history. Accident-free with sensor report available. Cruise control, rear camera, dual-zone AC. Istimara valid. Reason for selling: company car now. Inspection welcome in Riyadh.",
    price: 21500, currency: "USD", priceType: "negotiable", condition: "good",
    category: "vehicles", seller: "Khalid Al-Otaibi", city: "Riyadh", country: "Saudi Arabia",
    theme: "car", featured: true, hours: 17, views: 812,
  },
  {
    title: "MacBook Pro 14\" M1 Pro, 16GB/512GB",
    description:
      "M1 Pro MacBook Pro 14-inch, 16GB RAM, 512GB SSD. Battery health 91%. Superb for developers and designers, silent and cool. Includes original box and 96W charger. Cash or bank transfer in Riyadh.",
    price: 980, currency: "USD", priceType: "negotiable", condition: "good",
    category: "computers", seller: "Khalid Al-Otaibi", city: "Riyadh", country: "Saudi Arabia",
    theme: "macbook", hours: 26, views: 289,
  },
  {
    title: "Samsung 65-inch QLED 4K, Q70 series",
    description:
      "Bright 65-inch QLED, perfect for a big majlis. Used two years, panel flawless. Includes original remote, stand and wall mount. Collection from Olaya.",
    price: 540, currency: "USD", priceType: "fixed", condition: "good",
    category: "electronics", seller: "Khalid Al-Otaibi", city: "Riyadh", country: "Saudi Arabia",
    theme: "tv", hours: 44, views: 205,
  },
  {
    title: "Giant TCR Advanced road bike, size M",
    description:
      "Full carbon Giant TCR with Ultegra groupset. Ridden one season on the Lusail loop, always garage stored. New chain and cassette. Weight 7.9kg. Size M fits 170-180cm. Test ride welcome with ID.",
    price: 690, currency: "USD", priceType: "negotiable", condition: "good",
    category: "bicycles", seller: "Nasser Al-Thani", city: "Doha", country: "Qatar",
    theme: "roadbike", hours: 9, views: 233,
  },
  {
    title: "iPhone 14 128GB Blue, battery 96%",
    description:
      "iPhone 14 in blue, 128GB, Gulf version. Battery health 96%, screen and back glass spotless. Used with case since day one. Box and cable included. Unlocked for all networks. Meet at The Pearl or City Center.",
    price: 555, currency: "USD", priceType: "fixed", condition: "like_new",
    category: "electronics", seller: "Nasser Al-Thani", city: "Doha", country: "Qatar",
    theme: "iphone", hours: 23, views: 302,
  },
  {
    title: "Nike Air Max 270, US 10.5, clean",
    description:
      "Air Max 270 in white and red, worn lightly for a month. Cleaned and boxed. Air units perfect, no squeaks. Meetup in Doha, delivery within the city for a small fee.",
    price: 85, currency: "USD", priceType: "negotiable", condition: "good",
    category: "sports", seller: "Nasser Al-Thani", city: "Doha", country: "Qatar",
    theme: "sneakers", delivery: true, hours: 39, views: 121,
  },
  {
    title: "LG OLED C1 55\", flawless panel",
    description:
      "OLED C1 with perfect panel, no burn-in, around 3500 hours. Movie nights in our majlis never looked better. Includes magic remote, stand and original box. Selling after upgrading to 65-inch. Pickup from Salmiya.",
    price: 510, currency: "USD", priceType: "negotiable", condition: "good",
    category: "electronics", seller: "Huda Al-Rashid", city: "Kuwait City", country: "Kuwait",
    theme: "tv", delivery: true, hours: 12, views: 258,
  },
  {
    title: "Doona car seat stroller, all-in-one",
    description:
      "The famous Doona - car seat that turns into a stroller in one click. Used for one baby, expiry far away, fabrics washed, crash history none. Includes infant insert and base. A lifesaver for quick trips.",
    price: 275, currency: "USD", priceType: "negotiable", condition: "good",
    category: "baby", seller: "Huda Al-Rashid", city: "Kuwait City", country: "Kuwait",
    theme: "stroller", hours: 30, views: 147,
  },
  {
    title: "MacBook Air M1, 8GB/256GB, 89% battery",
    description:
      "M1 MacBook Air in Space Gray. The best value laptop ever made - fast, fanless, silent. Battery health 89%. Includes original charger. Perfect for students. Collection from Hawalli or meet in a mall.",
    price: 610, currency: "USD", priceType: "fixed", condition: "good",
    category: "computers", seller: "Huda Al-Rashid", city: "Kuwait City", country: "Kuwait",
    theme: "macbook", hours: 46, views: 192,
  },
  {
    title: "Acoustic guitar for beginners + accessories",
    description:
      "Full-size acoustic guitar, warm sound, easy for learning. Few cosmetic scratches, strings recently changed. Includes gig bag, spare strings and picks. Cash on pickup in Sanaa.",
    price: 60, currency: "USD", priceType: "negotiable", condition: "good",
    category: "music", seller: "Tariq Al-Ansi", city: "Sanaa", country: "Yemen",
    theme: "guitar", hours: 18, views: 83,
  },
  {
    title: "Mountain bike 26-inch, 21 speeds",
    description:
      "Sturdy 26-inch mountain bike with 21-speed Shimano gears. Just serviced: new chain, brakes adjusted, tyres hold air perfectly. Great for the mountain roads around Sanaa. Collection only.",
    price: 80, currency: "USD", priceType: "fixed", condition: "good",
    category: "bicycles", seller: "Tariq Al-Ansi", city: "Sanaa", country: "Yemen",
    theme: "mountainbike", hours: 42, views: 118,
  },
  {
    title: "Large indoor plant in ceramic pot",
    description:
      "Big healthy indoor plant, about 140cm tall, in a heavy ceramic pot. Grows fast and needs little care. Selling because we are moving. Bring a friend to carry it.",
    price: 12, currency: "USD", priceType: "negotiable", condition: "good",
    category: "home", seller: "Tariq Al-Ansi", city: "Sanaa", country: "Yemen",
    theme: "plant", hours: 60, views: 59,
  },
  {
    title: "Toyota Land Cruiser Prado TXL 2017",
    description:
      "Prado TXL V6, 98,000 km, agency serviced with full records. Accident-free, radar and sunroof, leather seats. New tyres all round. Ready for any wadi or dune. Inspection welcome in Muscat.",
    price: 27500, currency: "USD", priceType: "negotiable", condition: "good",
    category: "vehicles", seller: "Salim Al-Balushi", city: "Muscat", country: "Oman",
    theme: "car", featured: true, hours: 15, views: 665,
  },
  {
    title: "Trek Marlin 7 mountain bike, size L",
    description:
      "Hybrid MTB in great shape, ridden on tarmac mostly. Recently tuned: new brake pads, new grips. Size L frame. Perfect for wadi rides and the Al Amrat climbs. Test ride welcome.",
    price: 245, currency: "USD", priceType: "fixed", condition: "good",
    category: "bicycles", seller: "Salim Al-Balushi", city: "Muscat", country: "Oman",
    theme: "mountainbike", hours: 34, views: 164,
  },
  {
    title: "New Balance 574 classics, US 9, like new",
    description:
      "Classic 574 in navy, worn twice - wrong size for me. US 9. Basically new, comes with original box. Meetup in Qurum or delivery within Muscat.",
    price: 60, currency: "USD", priceType: "fixed", condition: "like_new",
    category: "sports", seller: "Salim Al-Balushi", city: "Muscat", country: "Oman",
    theme: "sneakers", delivery: true, hours: 50, views: 92,
  },

  /* ---------------------- Rest of the world ---------------------- */
  {
    title: "MacBook Pro 16\" M2 Pro, 16GB/1TB",
    description:
      "Powerhouse M2 Pro MacBook Pro 16-inch, 1TB SSD. Battery health 95%, cycle count 140. Includes original box, 140W charger and a tomtoc case. Local pickup in Logan Square or insured shipping in the US.",
    price: 1750, currency: "USD", priceType: "negotiable", condition: "like_new",
    category: "computers", seller: "James O'Connor", city: "Chicago", country: "United States",
    theme: "macbook", hours: 11, views: 301,
  },
  {
    title: "Specialized Rockhopper 29er, size M",
    description:
      "Reliable hardtail MTB, ridden two seasons on the Palos trails. New drivetrain cables, tubeless ready wheels. Size M fits 168-180cm. Cash and carry, test ride around the block welcome.",
    price: 480, currency: "USD", priceType: "negotiable", condition: "good",
    category: "bicycles", seller: "James O'Connor", city: "Chicago", country: "United States",
    theme: "mountainbike", hours: 37, views: 173,
  },
  {
    title: "iPhone 13 128GB, battery 91%",
    description:
      "iPhone 13 in Starlight, 128GB. Battery health 91%, screen perfect, small scuff on the frame edge. Unlocked, works with any carrier. Box and cable included. Cash or UPI on pickup in Bandra.",
    price: 470, currency: "USD", priceType: "negotiable", condition: "good",
    category: "electronics", seller: "Priya Sharma", city: "Mumbai", country: "India",
    theme: "iphone", hours: 8, views: 348,
  },
  {
    title: "3-seater fabric sofa, dark grey",
    description:
      "Compact three-seater in dark grey fabric, ideal for a Mumbai apartment. Solid wood frame, cushions firm, freshly shampooed. Only selling because of relocating to Pune. Pickup from Andheri, building lift available.",
    price: 185, currency: "USD", priceType: "negotiable", condition: "good",
    category: "furniture", seller: "Priya Sharma", city: "Mumbai", country: "India",
    theme: "sofa", hours: 32, views: 141,
  },
  {
    title: "Nike Revolution 6 running shoes, UK 8",
    description:
      "Lightly used Revolution 6, maybe 30 km of easy jogging. Cleaned and boxed. Soft foam, great casual runner. Meetup at a metro station or courier across Mumbai.",
    price: 42, currency: "USD", priceType: "fixed", condition: "good",
    category: "sports", seller: "Priya Sharma", city: "Mumbai", country: "India",
    theme: "sneakers", hours: 54, views: 96,
  },
  {
    title: "Breville Barista Express espresso machine",
    description:
      "The home barista classic - built-in grinder, dose control, steam wand. Descaled regularly, new group gasket. Includes milk jug and tamper. Pickup from Bondi, can deliver in the eastern suburbs.",
    price: 330, currency: "USD", priceType: "negotiable", condition: "good",
    category: "home", seller: "Olivia Bennett", city: "Sydney", country: "Australia",
    theme: "espresso", delivery: true, hours: 16, views: 187,
  },
  {
    title: "Giant Contend SL road bike, size M",
    description:
      "Alloy Giant with carbon fork and Tiagra groupset. Serviced last month, new bar tape. Rides beautifully down Beach Road. Size M fits 170-180cm. Pedals and two bottle cages included.",
    price: 620, currency: "USD", priceType: "fixed", condition: "good",
    category: "bicycles", seller: "Olivia Bennett", city: "Sydney", country: "Australia",
    theme: "roadbike", hours: 40, views: 158,
  },
  {
    title: "Monstera deliciosa, 1.5m, huge leaves",
    description:
      "Big healthy monstera grown on my covered balcony. Fenestrated leaves on every stem, new growth coming. Pot included. It is heavy - bring a friend or a ute.",
    price: 45, currency: "USD", priceType: "fixed", condition: "good",
    category: "home", seller: "Olivia Bennett", city: "Sydney", country: "Australia",
    theme: "plant", hours: 62, views: 103,
  },
  {
    title: "Dacia Logan 2019, 1.5 dCi, 78,000 km",
    description:
      "Economical Logan diesel, one owner, full service history. Very low fuel consumption, ideal for city and highway. Papers in order, visite technique valid. Inspection welcome in Casablanca.",
    price: 9600, currency: "USD", priceType: "negotiable", condition: "good",
    category: "vehicles", seller: "Youssef Benali", city: "Casablanca", country: "Morocco",
    theme: "car", hours: 20, views: 427,
  },
  {
    title: "De'Longhi Magnifica S bean-to-cup",
    description:
      "Automatic espresso machine, works perfectly. Adjustable grinder, brews espresso and long coffee. Deep cleaned, new water filter. Selling because I received a newer model as a gift. Delivery possible in Casablanca.",
    price: 215, currency: "USD", priceType: "negotiable", condition: "good",
    category: "home", seller: "Youssef Benali", city: "Casablanca", country: "Morocco",
    theme: "espresso", delivery: true, hours: 36, views: 133,
  },
  {
    title: "Levi's denim trucker jacket, size M",
    description:
      "Classic Levi's trucker jacket in mid-wash denim, worn one season. No tears, all buttons original. Fits true to size. Cash on delivery in Maarif or pickup downtown.",
    price: 45, currency: "USD", priceType: "fixed", condition: "good",
    category: "fashion", seller: "Youssef Benali", city: "Casablanca", country: "Morocco",
    theme: "jacket", hours: 51, views: 88,
  },
  {
    title: "iPhone 12 Pro 128GB, Pacific Blue",
    description:
      "iPhone 12 Pro, 128GB in Pacific Blue. Battery health 85%, back glass clean, screen has a faint scratch only visible when off. Unlocked, works with MTN and Airtel. Includes case and cable. Pickup on the Island or Lekki.",
    price: 340, currency: "USD", priceType: "negotiable", condition: "good",
    category: "electronics", seller: "Chinedu Okonkwo", city: "Lagos", country: "Nigeria",
    theme: "iphone", hours: 25, views: 276,
  },
  {
    title: "Samsung 50-inch 4K Smart TV",
    description:
      "50-inch Samsung 4K smart TV, about two years old, picture still sharp and bright. Includes remote and stand. Selling because I am upgrading to 65 inches. Pickup from Lekki Phase 1.",
    price: 290, currency: "USD", priceType: "fixed", condition: "good",
    category: "electronics", seller: "Chinedu Okonkwo", city: "Lagos", country: "Nigeria",
    theme: "tv", hours: 48, views: 168,
  },
];

async function main() {
  console.log("Seeding marketplace demo data...");

  // Clean slate (order matters for FKs)
  await db.message.deleteMany();
  await db.conversation.deleteMany();
  await db.favorite.deleteMany();
  await db.listing.deleteMany();
  await db.user.deleteMany({ where: { isDemoSeller: true } });
  await db.category.deleteMany();

  // Categories (full localized tree; demo listings reference top-level slugs)
  const categoryBySlug = new Map<string, string>();
  for (const node of ALL_CATEGORY_NODES) {
    const slug = listingCategorySlug(node);
    const created = await db.category.create({
      data: {
        slug,
        name: node.names.en,
        icon: node.icon,
        path: node.path.join("/"),
        depth: node.depth,
        names: JSON.stringify(node.names),
      },
    });
    categoryBySlug.set(slug, created.id);
  }
  console.log(`Created ${ALL_CATEGORY_NODES.length} categories`);

  // Demo sellers
  const sellerByName = new Map<string, string>();
  for (const seller of SELLERS) {
    const created = await db.user.create({
      data: {
        name: seller.name,
        email: seller.email,
        city: seller.city,
        country: seller.country,
        isDemoSeller: true,
        createdAt: hoursAgo(24 * 400),
      },
    });
    sellerByName.set(seller.name, created.id);
  }
  console.log(`Created ${SELLERS.length} demo sellers`);

  // Listings. A few demo entries still use legacy top-level names; map the
  // ones that moved and skip the rest quietly instead of logging 30 warnings.
  const legacyCategory: Record<string, string> = {
    bicycles: "vehicles/bicycles",
    pets: "animals",
  };
  let createdListings = 0;
  let skippedListings = 0;
  for (const l of LISTINGS) {
    const sellerId = sellerByName.get(l.seller);
    const categoryId = categoryBySlug.get(legacyCategory[l.category] ?? l.category);
    if (!sellerId || !categoryId) {
      skippedListings++;
      continue;
    }
    await db.listing.create({
      data: {
        title: l.title,
        description: l.description,
        price: l.price,
        currency: l.currency,
        priceType: l.priceType,
        condition: l.condition,
        categoryId,
        sellerId,
        city: l.city,
        country: l.country,
        images: JSON.stringify(images(l.theme, 3)),
        featured: l.featured ?? false,
        delivery: l.delivery ?? false,
        views: l.views,
        createdAt: hoursAgo(l.hours),
        updatedAt: hoursAgo(l.hours),
      },
    });
    createdListings++;
  }
  console.log(
    `Created ${createdListings} listings` +
      (skippedListings ? ` (${skippedListings} legacy-category entries skipped)` : ""),
  );

  const counts = {
    users: await db.user.count(),
    categories: await db.category.count(),
    listings: await db.listing.count(),
  };
  console.log("Done:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
