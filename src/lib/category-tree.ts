/**
 * Localized category taxonomy for Sellbye.
 *
 * Source of truth for the 3-level category tree (top level → sub → leaf)
 * in English, German and Arabic. Names are market-native terms, not
 * literal translations of the English.
 *
 * Top-level slugs must match the existing Category rows (electronics,
 * vehicles, fashion, ...) so old links and seeded listings keep working.
 */

export const CATEGORY_LANGUAGES = ["en", "de", "ar"] as const;
export type CategoryLanguage = (typeof CATEGORY_LANGUAGES)[number];

/** A node: [slug, en, de, ar, children?] */
type Node = [string, string, string, string, Node[]?];

const TREE: Node[] = [
  ["electronics", "Electronics", "Elektronik", "إلكترونيات", [
    ["tvs", "TVs", "Fernseher", "أجهزة تلفاز"],
    ["smart-tv", "Smart TVs", "Smart-TVs", "تلفازات ذكية"],
    ["receivers", "Receivers", "Receiver", "رسيفرات"],
    ["kitchen-appliances", "Kitchen Appliances", "Küchengeräte", "أجهزة المطبخ"],
    ["refrigerators", "Refrigerators & Freezers", "Kühlschränke & Gefriergeräte", "ثلاجات ومجمدات"],
    ["washing-machines", "Washing Machines & Dryers", "Waschmaschinen & Trockner", "غسالات ومجففات"],
    ["fans-heaters", "Fans & Heaters", "Ventilatoren & Heizlüfter", "مراوح ودفايات"],
    ["lighting", "Lamps & Lighting", "Lampen & Beleuchtung", "مصابيح وإضاءة"],
    ["irons-steamers", "Irons & Steamers", "Bügeleisen & Dampfreiniger", "مكاوي وأجهزة بخار"],
    ["security-cameras", "Security Cameras", "Überwachungskameras", "كاميرات مراقبة"],
  ]],

  ["phones-tablets", "Phones & Tablets", "Handys & Tablets", "الهواتف والأجهزة اللوحية", [
    ["smartphones", "Smartphones", "Smartphones", "هواتف ذكية"],
    ["tablets", "Tablets", "Tablets", "أجهزة لوحية"],
    ["chargers-cables", "Chargers & Cables", "Ladegeräte & Kabel", "شواحن وكابلات"],
    ["phone-cases", "Phone Cases & Covers", "Handyhüllen & Cover", "أغطية وجرابات الهواتف"],
    ["screen-protectors", "Screen Protectors", "Displayschutz", "واقيات الشاشة"],
    ["feature-phones", "Feature Phones", "Tastenhandys", "هواتف عادية"],
  ]],

  ["computers", "Computers", "Computer", "كمبيوتر", [
    ["desktop-pcs", "Desktop PCs", "Desktop-PCs", "حواسيب مكتبية"],
    ["laptops", "Notebooks & Laptops", "Notebooks & Laptops", "حواسيب محمولة"],
    ["components", "Components", "Komponenten", "مكونات داخلية", [
      ["cases-psu", "Cases & Power Supplies", "Gehäuse & Netzteile", "صناديق ومزودات طاقة"],
      ["graphics-cards", "Graphics Cards", "Grafikkarten", "كروت شاشة"],
      ["motherboards", "Motherboards", "Mainboards", "لوحات أم"],
      ["processors", "Processors", "Prozessoren", "معالجات"],
      ["ram-storage", "RAM & Storage", "Arbeitsspeicher & Festplatten", "ذاكرة وأقراص تخزين"],
    ]],
    ["monitors", "Monitors", "Monitore", "شاشات", [
      ["gaming-monitors", "Gaming Monitors", "Gaming-Monitore", "شاشات ألعاب"],
      ["office-monitors", "Office Monitors", "Office-Monitore", "شاشات مكتبية"],
      ["4k-monitors", "4K & UHD", "4K & UHD", "شاشات 4K فائقة الدقة"],
    ]],
    ["networking", "Networking", "Netzwerk", "الشبكات", [
      ["cables-switches", "Cables & Switches", "Kabel & Switches", "كابلات ومحولات"],
      ["routers", "Routers", "Router", "راوترات"],
    ]],
    ["peripherals", "Accessories", "Zubehör", "ملحقات الكمبيوتر", [
      ["keyboards", "Keyboards", "Tastaturen", "لوحات مفاتيح"],
      ["mice", "Mice", "Mäuse", "فأرات"],
      ["printers-scanners", "Printers & Scanners", "Drucker & Scanner", "طابعات وماسحات"],
      ["webcams-microphones", "Webcams & Microphones", "Webcams & Mikrofone", "كاميرات ومايكروفونات"],
      ["audio-headphones", "Audio & Headphones", "Audio & Kopfhörer", "صوتيات وسماعات"],
    ]],
  ]],

  ["fashion", "Fashion", "Mode", "أزياء", [
    ["women", "Women", "Damen", "نساء", [
      ["dresses", "Dresses", "Kleider", "فساتين"],
      ["handbags", "Bags & Handbags", "Handtaschen", "حقائب يد"],
      ["jackets-coats-w", "Jackets & Coats", "Jacken & Mäntel", "جاكيتات ومعاطف"],
      ["jewellery", "Jewellery", "Schmuck", "مجوهرات"],
      ["knitwear-w", "Knitwear", "Strick", "تريكو"],
      ["shoes-w", "Shoes", "Schuhe", "أحذية"],
      ["skirts", "Skirts", "Röcke", "تنانير"],
      ["tops-blouses", "Tops & Blouses", "Oberteile & Blusen", "بلوزات وقمصان نسائية"],
      ["trousers-jeans-w", "Trousers & Jeans", "Hosen & Jeans", "بناطيل وجينز"],
    ]],
    ["men", "Men", "Herren", "رجال", [
      ["trousers-jeans-m", "Trousers & Jeans", "Hosen & Jeans", "بناطيل وجينز"],
      ["shoes-m", "Shoes", "Schuhe", "أحذية"],
      ["tshirts-shirts", "T-Shirts & Shirts", "T-Shirts & Hemden", "تيشيرتات وقمصان"],
      ["jackets-coats-m", "Jackets & Coats", "Jacken & Mäntel", "جاكيتات ومعاطف"],
      ["suits-blazers", "Suits & Blazers", "Anzüge & Sakkos", "بدلات وجاكيتات رسمية"],
      ["watches", "Watches", "Uhren", "ساعات"],
    ]],
    ["kids-fashion", "Kids", "Kinder", "أطفال", [
      ["baby-clothing", "Baby Clothing", "Babykleidung", "ملابس أطفال رضع"],
      ["boys-clothing", "Boys' Clothing", "Jungenkleidung", "ملابس أولاد"],
      ["girls-clothing", "Girls' Clothing", "Mädchenkleidung", "ملابس بنات"],
      ["kids-shoes", "Kids' Shoes", "Kinderschuhe", "أحذية أطفال"],
    ]],
    ["accessories", "Accessories", "Accessoires", "إكسسوارات", [
      ["belts-wallets", "Belts & Wallets", "Gürtel & Geldbörsen", "أحزمة ومحافظ"],
      ["hats-caps", "Hats & Caps", "Hüte & Kappen", "قبعات وكابات"],
      ["sunglasses", "Sunglasses", "Sonnenbrillen", "نظارات شمسية"],
      ["other-accessories", "Other", "Sonstiges", "أخرى"],
    ]],
  ]],

  ["vehicles", "Vehicles", "Fahrzeuge", "سيارات ومركبات", [
    ["cars", "Cars", "Autos", "سيارات", [
      ["cars-new", "Cars", "Autos", "سيارات"],
      ["car-parts", "Spare Parts", "Ersatzteile", "قطع غيار"],
      ["car-accessories", "Accessories", "Zubehör", "ملحقات"],
    ]],
    ["motorcycles", "Motorcycles", "Motorräder", "دراجات نارية", [
      ["motorcycles-new", "Motorcycles", "Motorräder", "دراجات نارية"],
      ["motorcycle-parts", "Spare Parts", "Ersatzteile", "قطع غيار"],
      ["motorcycle-accessories", "Accessories", "Zubehör", "ملحقات"],
    ]],
    ["bicycles", "Bicycles", "Fahrräder", "دراجات هوائية", [
      ["bicycles-new", "Bicycles", "Fahrräder", "دراجات هوائية"],
      ["bicycle-parts", "Spare Parts", "Ersatzteile", "قطع غيار"],
      ["bicycle-accessories", "Accessories", "Zubehör", "ملحقات"],
    ]],
  ]],

  ["property", "Property", "Immobilien", "عقارات", [
    ["apartments", "Apartments", "Wohnungen", "شقق"],
    ["offices", "Offices", "Büros", "مكاتب"],
    ["shops", "Shops", "Läden", "محلات تجارية"],
    ["garages", "Garages", "Garagen", "كراجات"],
    ["land", "Land & Plots", "Grundstücke", "أراضٍ"],
  ]],

  ["services", "Services", "Dienstleistungen", "خدمات", [
    ["beauty-wellness", "Beauty & Wellness", "Beauty & Wellness", "جمال وعناية"],
    ["moving-transport", "Moving & Transport", "Umzug & Transport", "نقل وشحن"],
    ["trades-repair", "Trades & Repair", "Handwerk & Reparatur", "حرف وصيانة"],
    ["cleaning-household", "Cleaning & Household", "Reinigung & Haushalt", "تنظيف ومنزل"],
    ["events-photography", "Events & Photography", "Events & Fotografie", "مناسبات وتصوير"],
    ["garden-outdoor-services", "Garden & Outdoor", "Garten & Außenbereich", "حدائق ومساحات خارجية"],
    ["tutoring-childcare", "Tutoring & Childcare", "Nachhilfe & Betreuung", "دروس خصوصية ورعاية"],
  ]],

  ["diy-tools", "DIY & Tools", "Heimwerken & Werkzeug", "أعمال يدوية وأدوات", [
    ["hand-tools", "Hand Tools", "Handwerkzeuge", "أدوات يدوية"],
    ["ladders", "Ladders & Scaffolding", "Leitern & Gerüste", "سلالم وسقالات"],
    ["paint-wallpaper", "Paint & Wallpaper", "Farbe & Tapeten", "دهانات وورق جدران"],
    ["power-tools", "Power Tools", "Elektrowerkzeuge", "أدوات كهربائية"],
  ]],

  ["kitchen-dining", "Kitchen & Dining", "Küche & Esszimmer", "المطبخ والسفرة", [
    ["bakeware", "Bakeware", "Backformen", "قوالب خبز"],
    ["cookware", "Cookware & Pans", "Töpfe & Pfannen", "قدور ومقالي"],
    ["cutlery", "Cutlery", "Besteck", "أدوات مائدة"],
    ["food-storage", "Food Storage", "Aufbewahrung", "أدوات تخزين طعام"],
    ["tableware", "Tableware & Glassware", "Geschirr & Gläser", "أوانٍ وكاسات"],
  ]],

  ["animals", "Animals", "Tiere", "حيوانات", [
    ["pigeons", "Pigeons", "Tauben", "حمام"],
    ["sheep", "Sheep", "Lämmer", "أغنام"],
    ["cattle", "Cattle", "Kühe", "أبقار"],
    ["chickens", "Chickens", "Hühner", "دجاج"],
    ["birds", "Birds", "Vögel", "طيور"],
    ["dogs", "Dogs", "Hunde", "كلاب"],
    ["animal-feed", "Feed", "Futter", "أعلاف"],
  ]],

  ["agriculture", "Farming", "Landwirtschaft", "الزراعة", [
    ["crops", "Crops", "Nutzpflanzen", "محاصيل"],
    ["farm-machinery-agri", "Farm Machinery", "Landmaschinen", "آليات زراعية"],
    ["houseplants", "Houseplants", "Zimmerpflanzen", "نباتات منزلية"],
    ["seeds", "Seeds", "Saatgut", "بذور"],
    ["farm-tools", "Farming Tools", "Landwirtschaftliche Werkzeuge", "أدوات زراعية"],
  ]],

  ["food", "Food & Drink", "Lebensmittel", "أطعمة ومشروبات", [
    ["fruit", "Fruit", "Obst", "فواكه"],
    ["vegetables", "Vegetables", "Gemüse", "خضار"],
    ["meat", "Meat", "Fleisch", "لحوم"],
    ["homemade", "Homemade", "Hausgemachtes", "مصنوع منزليًا"],
    ["dairy", "Dairy Products", "Milchprodukte", "منتجات ألبان"],
    ["honey", "Honey", "Honig", "عسل"],
    ["other-food", "Other", "Sonstiges", "أخرى"],
  ]],

  ["furniture", "Furniture", "Möbel", "أثاث", [
    ["living-room", "Living Room", "Wohnzimmer", "غرفة المعيشة", [
      ["sofas", "Sofas & Sectionals", "Sofas & Ecksofas", "كنب وطقم جلوس"],
      ["tv-units", "TV & Media Units", "TV- & Medienmöbel", "وحدات تلفاز ووسائط"],
      ["armchairs", "Armchairs & Recliners", "Sessel & Relaxsessel", "كراسي مريحة وهزازة"],
      ["rugs-furniture", "Rugs", "Teppiche", "سجاد"],
      ["shelving", "Shelving & Bookcases", "Regale & Bücherschränke", "أرفف ومكتبات"],
    ]],
    ["office-furniture", "Office Furniture", "Büromöbel", "أثاث مكتبي", [
      ["desks", "Desks", "Schreibtische", "مكاتب"],
      ["cabinets", "Cabinets", "Schränke", "خزائن"],
      ["office-chairs", "Office Chairs", "Bürostühle", "كراسي مكتب"],
    ]],
    ["bedroom", "Bedroom", "Schlafzimmer", "غرفة النوم", [
      ["beds", "Beds & Frames", "Betten & Bettgestelle", "أسرّة وهياكل"],
      ["mattresses", "Mattresses", "Matratzen", "مراتب"],
      ["wardrobes", "Wardrobes", "Kleiderschränke", "خزائن ملابس"],
      ["nightstands", "Nightstands & Dressers", "Nachttische & Kommoden", "طاولات جانبية وأدراج"],
    ]],
  ]],

  ["lessons", "Lessons & Courses", "Unterricht", "دورات ودروس", [
    ["school-courses", "School Courses", "Schulkurse", "دورات مدرسية"],
    ["private-tuition", "Private Tuition", "Privatunterricht", "دروس خصوصية"],
    ["vocational-training", "Vocational Training", "Ausbildung", "تدريب مهني"],
  ]],

  ["sports", "Sports & Leisure", "Sport & Freizeit", "رياضة وترفيه", [
    ["team-sports", "Team Sports", "Teamsport", "رياضات جماعية", [
      ["football", "Football", "Fußball", "كرة قدم"],
      ["chess", "Chess", "Schach", "شطرنج"],
      ["card-games", "Card Games", "Kartenspiele", "ألعاب ورق"],
    ]],
  ]],

  ["free", "Free & Swap", "Verschenken & Tauschen", "مجاني وتبادل", [
    ["free-to-collect", "Free to Collect", "Zu verschenken", "مجانًا للاستلام"],
    ["swap-trade", "Swap & Trade", "Tauschen", "تبادل"],
  ]],
];

export interface CategoryNode {
  slug: string;
  /** Path of slugs from the top level down to this node. */
  path: string[];
  depth: 1 | 2 | 3;
  /** Localized names, keyed by language. */
  names: Record<CategoryLanguage, string>;
  icon: string;
  children: CategoryNode[];
}

/** Icons for the top-level categories (lucide names used by the app). */
const TOP_ICONS: Record<string, string> = {
  electronics: "Smartphone",
  "phones-tablets": "Tablet",
  computers: "Laptop",
  fashion: "Shirt",
  vehicles: "Car",
  property: "Building2",
  services: "Wrench",
  "diy-tools": "Hammer",
  "kitchen-dining": "UtensilsCrossed",
  animals: "PawPrint",
  agriculture: "Sprout",
  food: "Apple",
  furniture: "Armchair",
  lessons: "GraduationCap",
  sports: "Dumbbell",
  free: "Gift",
};

const DEPTH_ICONS: Record<number, string> = { 2: "Folder", 3: "Tag" };

function build(nodes: Node[], parentPath: string[], depth: 1 | 2 | 3): CategoryNode[] {
  return nodes.map(([slug, en, de, ar, children]) => {
    const path = [...parentPath, slug];
    return {
      slug,
      path,
      depth,
      names: { en, de, ar },
      icon: depth === 1 ? (TOP_ICONS[slug] ?? "Folder") : DEPTH_ICONS[depth],
      children: children ? build(children, path, (depth + 1) as 2 | 3) : [],
    };
  });
}

/** The full tree. */
export const CATEGORY_TREE: CategoryNode[] = build(TREE, [], 1);

/** Flat list of every node in the tree. */
export const ALL_CATEGORY_NODES: CategoryNode[] = (() => {
  const out: CategoryNode[] = [];
  const walk = (nodes: CategoryNode[]) => {
    for (const n of nodes) {
      out.push(n);
      walk(n.children);
    }
  };
  walk(CATEGORY_TREE);
  return out;
})();

/** Lookup by full slug path, e.g. "vehicles/cars/suvs". */
export const CATEGORY_BY_PATH = new Map<string, CategoryNode>(
  ALL_CATEGORY_NODES.map((n) => [n.path.join("/"), n]),
);

/** Lookup by the slug that is unique across the whole tree. */
export const CATEGORY_BY_SLUG = new Map<string, CategoryNode>(
  ALL_CATEGORY_NODES.map((n) => [n.slug, n]),
);

/**
 * The slug stored on a listing's Category row. Top-level categories keep
 * their plain slug ("fashion"), deeper ones are namespaced by their parent
 * so that e.g. "shoes" in Women and Men stay distinct:
 *   "fashion/women/shoes", "fashion/men/shoes".
 */
export function listingCategorySlug(node: CategoryNode): string {
  if (node.depth === 1) return node.slug;
  const parent = node.path[node.path.length - 2];
  return `${parent}/${node.slug}`;
}

export interface CategoryOption {
  /** Full path, e.g. "fashion/women/shoes" — used for filtering. */
  value: string;
  /** Stored slug on the Category row. */
  slug: string;
  depth: 1 | 2 | 3;
  names: Record<CategoryLanguage, string>;
  icon: string;
}

/** Every node as a picker option, in tree order (parents before children). */
export const CATEGORY_OPTIONS: CategoryOption[] = ALL_CATEGORY_NODES.map((n) => ({
  value: n.path.join("/"),
  slug: listingCategorySlug(n),
  depth: n.depth,
  names: n.names,
  icon: n.icon,
}));

/**
 * True when `slug` is a node of this tree, so old top-level filters and
 * listings seeded before the tree existed still resolve.
 */
export function isKnownCategorySlug(slug: string): boolean {
  return CATEGORY_BY_SLUG.has(slug) || CATEGORY_BY_PATH.has(slug);
}

/** Translate a filter value ("fashion/women/shoes") into a list of slugs. */
export function categorySlugsForFilter(value: string): string[] {
  const node = CATEGORY_BY_PATH.get(value);
  if (!node) return [value];
  // Filtering by a parent matches the parent row plus all descendants
  // (recursively, so selecting "computers" also includes "computers/components/
  // graphics-cards").
  const slugs: string[] = [];
  const walk = (n: CategoryNode) => {
    slugs.push(listingCategorySlug(n));
    n.children.forEach(walk);
  };
  walk(node);
  return slugs;
}
