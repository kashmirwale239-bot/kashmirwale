/**
 * Demo department #2: a saffron & dry-fruit seller, so the multi-department storefront,
 * pack-size pricing and food details can be reviewed before real sellers join.
 * Prices are illustrative only. Images: Pexels (free licence).
 */
import type { Category, Store, Variant } from './types';

const px = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1200`;

export const DEMO_FOOD_STORE: Store = {
  id: 'demo-store-food',
  slug: 'pampore-saffron-co',
  name: 'Pampore Saffron Co. (demo)',
  tagline: 'Saffron and dry fruits from Pampore',
  bio: 'Demo seller for the Saffron & Dry Fruits department. Real food sellers show their FSSAI licence here.',
  location: 'Pampore, Kashmir',
  verified: true,
  whatsapp: '',
};
export const DEMO_FOOD_FSSAI = 'DEMO (shown once the seller adds it)';

export const DEMO_DATES_STORE: Store = {
  id: 'demo-store-dates',
  slug: 'lal-chowk-dates',
  name: 'Lal Chowk Dates & Dry Fruits (demo)',
  tagline: 'Premium dates, packed fresh in Srinagar',
  bio: 'Demo seller for dates: Medjool, Ajwa, Safawi and Kimia, sorted and packed in Srinagar.',
  location: 'Lal Chowk, Srinagar',
  verified: true,
  whatsapp: '',
};

export const DEMO_STORES = [DEMO_FOOD_STORE, DEMO_DATES_STORE];

const CREATED = new Date('2026-12-15').toISOString();

export const demoFoodCategories: Category[] = [
  {
    id: 'demo-cat-food',
    slug: 'saffron-dry-fruits',
    name: 'Saffron & Dry Fruits',
    description: 'Pampore saffron, Kashmiri walnuts, mamra almonds and more, from verified sellers.',
    image: px(33654800),
    sort_order: 20,
    created_at: CREATED,
    parent_slug: null,
    department: 'food',
    seo_title: 'Kashmiri Saffron & Dry Fruits Online: Pampore Kesar, Walnuts, Almonds',
    seo_intro:
      'Buy Kashmiri saffron (kesar) from Pampore, walnuts (akhrot), mamra almonds and dried apricots directly from verified Kashmiri sellers. Every food seller shows an FSSAI licence and every listing is reviewed before it goes live.',
  },
  {
    id: 'demo-cat-saffron',
    slug: 'kashmiri-saffron',
    name: 'Kashmiri Saffron',
    description: 'Mongra and lacha saffron from Pampore.',
    image: px(10487658),
    sort_order: 21,
    created_at: CREATED,
    parent_slug: 'saffron-dry-fruits',
    department: 'food',
    seo_title: 'Kashmiri Saffron (Kesar) Online: Pampore Mongra & Lacha Saffron',
    seo_intro: '',
  },
  {
    id: 'demo-cat-dates',
    slug: 'dates',
    name: 'Dates',
    description: 'Medjool, Ajwa, Safawi and Kimia dates, packed in Srinagar.',
    image: px(18121300),
    sort_order: 23,
    created_at: CREATED,
    parent_slug: 'saffron-dry-fruits',
    department: 'food',
    seo_title: 'Buy Dates Online: Medjool, Ajwa, Safawi & Kimia Dates (Khajoor)',
    seo_intro: '',
  },
  {
    id: 'demo-cat-dryfruit',
    slug: 'dry-fruits',
    name: 'Dry Fruits',
    description: 'Walnuts, almonds, apricots and dates.',
    image: px(18930135),
    sort_order: 22,
    created_at: CREATED,
    parent_slug: 'saffron-dry-fruits',
    department: 'food',
    seo_title: 'Kashmiri Dry Fruits Online: Walnuts, Mamra Almonds, Apricots',
    seo_intro: '',
  },
];

interface FoodSeed {
  slug: string;
  code: string;
  name: string;
  category: string;
  description: string;
  images: number[];
  variants: Variant[];
  attributes: Record<string, string>;
  tags: string[];
  featured?: boolean;
  store?: string;
}

const seeds: FoodSeed[] = [
  {
    slug: 'pampore-mongra-saffron-kesar',
    code: 'PS-201',
    name: 'Pampore Mongra Saffron (Kesar), Grade A1',
    category: 'kashmiri-saffron',
    description:
      'Deep-red mongra threads hand-separated after the autumn harvest in Pampore. Strong aroma and colour: a few threads are enough for kahwa, biryani or kheer. Packed in an airtight glass jar.',
    images: [36698795, 33654800],
    variants: [
      { label: '1 g', price: 650 },
      { label: '2 g', price: 1250 },
      { label: '5 g', price: 2950, mrp: 3250 },
    ],
    attributes: { Grade: 'Mongra A1', Origin: 'Pampore, Kashmir', 'Shelf life': '24 months', Storage: 'Cool, dark, airtight', Ingredients: '100% saffron stigmas' },
    tags: ['saffron', 'kesar', 'zafran', 'mongra', 'spice', 'gift'],
    featured: true,
  },
  {
    slug: 'kashmiri-lacha-saffron',
    code: 'PS-202',
    name: 'Kashmiri Lacha Saffron (Kesar)',
    category: 'kashmiri-saffron',
    description:
      'Whole saffron threads with a little of the yellow style left on, the traditional everyday grade. Good value for regular cooking and milk.',
    images: [10487658],
    variants: [
      { label: '1 g', price: 450 },
      { label: '2 g', price: 850 },
    ],
    attributes: { Grade: 'Lacha', Origin: 'Pampore, Kashmir', 'Shelf life': '24 months', Storage: 'Cool, dark, airtight', Ingredients: '100% saffron' },
    tags: ['saffron', 'kesar', 'zafran', 'lacha', 'spice'],
  },
  {
    slug: 'kashmiri-walnuts-in-shell-akhrot',
    code: 'PS-210',
    name: 'Kashmiri Paper-Shell Walnuts (Akhrot), In Shell',
    category: 'dry-fruits',
    description:
      'Thin-shelled walnuts from this season, easy to crack by hand. Light, buttery kernels. Sun-dried and sorted by size.',
    images: [18930135],
    variants: [
      { label: '500 g', price: 450 },
      { label: '1 kg', price: 850 },
    ],
    attributes: { Grade: 'Paper-shell, large', Origin: 'Kashmir', 'Shelf life': '9 months', Storage: 'Cool, dry place', Ingredients: 'Walnuts in shell' },
    tags: ['walnut', 'akhrot', 'dry fruit', 'nuts'],
    featured: true,
  },
  {
    slug: 'kashmiri-walnut-kernels-akhrot-giri',
    code: 'PS-211',
    name: 'Kashmiri Walnut Kernels (Akhrot Giri), Light Halves',
    category: 'dry-fruits',
    description: 'Light-coloured walnut halves, shelled by hand. Ready to eat or use in baking.',
    images: [14655679],
    variants: [
      { label: '250 g', price: 420 },
      { label: '500 g', price: 799 },
    ],
    attributes: { Grade: 'Light halves', Origin: 'Kashmir', 'Shelf life': '6 months', Storage: 'Airtight, refrigerate after opening', Ingredients: 'Walnut kernels' },
    tags: ['walnut', 'akhrot', 'giri', 'kernels', 'dry fruit', 'nuts'],
  },
  {
    slug: 'kashmiri-mamra-almonds-badam',
    code: 'PS-220',
    name: 'Kashmiri Mamra Almonds (Badam)',
    category: 'dry-fruits',
    description: 'Small, oil-rich mamra almonds with a concave shape and sweet taste. Traditionally soaked overnight.',
    images: [35339669, 7771998],
    variants: [
      { label: '250 g', price: 650 },
      { label: '500 g', price: 1250 },
    ],
    attributes: { Grade: 'Mamra', Origin: 'Kashmir', 'Shelf life': '9 months', Storage: 'Cool, dry place', Ingredients: 'Almonds' },
    tags: ['almond', 'badam', 'mamra', 'dry fruit', 'nuts'],
  },
  {
    slug: 'kashmiri-dried-apricots-khubani',
    code: 'PS-230',
    name: 'Dried Apricots (Khubani), Sun-Dried',
    category: 'dry-fruits',
    description: 'Naturally sun-dried apricots, no added sugar or sulphur. Chewy and sweet-sour.',
    images: [10111994],
    variants: [
      { label: '250 g', price: 299 },
      { label: '500 g', price: 550 },
    ],
    attributes: { Origin: 'Kashmir & Ladakh', 'Shelf life': '6 months', Storage: 'Cool, dry place', Ingredients: 'Apricots' },
    tags: ['apricot', 'khubani', 'dry fruit'],
  },
  {
    slug: 'kashmiri-dry-fruit-gift-box-dates',
    code: 'PS-240',
    name: 'Kashmiri Dry Fruit Gift Box with Dates',
    category: 'dry-fruits',
    description: 'Walnut kernels, mamra almonds, apricots and soft dates in a reusable box. Popular for Eid and Diwali gifting.',
    images: [20632754],
    variants: [
      { label: '500 g', price: 1150 },
      { label: '1 kg', price: 2150, mrp: 2400 },
    ],
    attributes: { Origin: 'Kashmir (dates imported)', 'Shelf life': '6 months', Storage: 'Cool, dry place', Ingredients: 'Walnuts, almonds, apricots, dates' },
    tags: ['gift', 'dates', 'khajoor', 'dry fruit', 'eid', 'diwali', 'hamper'],
  },
  {
    slug: 'kashmiri-kahwa-mix-with-saffron',
    code: 'PS-250',
    name: 'Kashmiri Kahwa Tea Mix with Saffron',
    category: 'kashmiri-saffron',
    description: 'Green tea with saffron, cardamom, cinnamon and rose petals, ready to brew. Add crushed almonds to serve.',
    images: [8329325],
    variants: [
      { label: '100 g', price: 350 },
      { label: '250 g', price: 799 },
    ],
    attributes: { Origin: 'Srinagar, Kashmir', 'Shelf life': '12 months', Storage: 'Airtight', Ingredients: 'Green tea, saffron, cardamom, cinnamon, rose petals' },
    tags: ['kahwa', 'tea', 'saffron', 'kesar', 'gift'],
  },
  // ---- dates seller ----
  {
    store: DEMO_DATES_STORE.id,
    slug: 'medjool-dates-jumbo-khajoor',
    code: 'LD-301',
    name: 'Medjool Dates, Jumbo (Khajoor)',
    category: 'dates',
    description: 'Large, soft Medjool dates with a caramel taste. Sorted by size and packed in Srinagar. Good for Ramadan, gifting and everyday snacking.',
    images: [18121300, 11682844],
    variants: [
      { label: '500 g', price: 899 },
      { label: '1 kg', price: 1699, mrp: 1850 },
    ],
    attributes: { Grade: 'Jumbo', Origin: 'Imported (Jordan / Palestine), packed in Srinagar', 'Shelf life': '12 months', Storage: 'Cool, dry place; refrigerate in summer', Ingredients: 'Medjool dates' },
    tags: ['dates', 'khajoor', 'khajur', 'medjool', 'ramadan', 'iftar', 'gift'],
    featured: true,
  },
  {
    store: DEMO_DATES_STORE.id,
    slug: 'ajwa-dates-premium',
    code: 'LD-302',
    name: 'Ajwa Dates, Premium (Khajoor)',
    category: 'dates',
    description: 'Dark, soft Ajwa dates with a mild, fruity sweetness. A favourite for Ramadan and gifting.',
    images: [31717524],
    variants: [
      { label: '500 g', price: 1250 },
      { label: '1 kg', price: 2350 },
    ],
    attributes: { Grade: 'Premium', Origin: 'Imported (Saudi Arabia), packed in Srinagar', 'Shelf life': '12 months', Storage: 'Cool, dry place', Ingredients: 'Ajwa dates' },
    tags: ['dates', 'khajoor', 'ajwa', 'ramadan', 'iftar'],
  },
  {
    store: DEMO_DATES_STORE.id,
    slug: 'safawi-dates',
    code: 'LD-303',
    name: 'Safawi Dates, Soft & Chewy',
    category: 'dates',
    description: 'Long, dark Safawi dates, soft and chewy with a rich taste. Great value for daily use.',
    images: [40209706],
    variants: [
      { label: '500 g', price: 699 },
      { label: '1 kg', price: 1299 },
    ],
    attributes: { Origin: 'Imported (Saudi Arabia), packed in Srinagar', 'Shelf life': '12 months', Storage: 'Cool, dry place', Ingredients: 'Safawi dates' },
    tags: ['dates', 'khajoor', 'safawi'],
  },
  {
    store: DEMO_DATES_STORE.id,
    slug: 'kimia-soft-dates',
    code: 'LD-304',
    name: 'Kimia Soft Dates (Mazafati)',
    category: 'dates',
    description: 'Very soft, moist black dates, naturally sweet. Keep refrigerated.',
    images: [15913423],
    variants: [
      { label: '500 g', price: 350 },
      { label: '1 kg', price: 650 },
    ],
    attributes: { Origin: 'Imported (Iran), packed in Srinagar', 'Shelf life': '6 months', Storage: 'Refrigerate', Ingredients: 'Kimia (Mazafati) dates' },
    tags: ['dates', 'khajoor', 'kimia', 'mazafati'],
  },
  {
    store: DEMO_DATES_STORE.id,
    slug: 'dates-gift-box-ramadan-eid',
    code: 'LD-310',
    name: 'Assorted Dates Gift Box for Ramadan & Eid',
    category: 'dates',
    description: 'Medjool, Ajwa and Safawi dates in a decorated gift box. Ready to give.',
    images: [7428090, 7249186],
    variants: [
      { label: '500 g box', price: 1450 },
      { label: '1 kg box', price: 2650 },
    ],
    attributes: { Origin: 'Imported dates, packed in Srinagar', 'Shelf life': '9 months', Storage: 'Cool, dry place', Ingredients: 'Medjool, Ajwa and Safawi dates' },
    tags: ['dates', 'khajoor', 'gift', 'ramadan', 'eid', 'hamper'],
  },
];

export const demoFoodProducts = seeds.map((s, i) => ({
  store: s.store ?? DEMO_FOOD_STORE.id,
  slug: s.slug,
  code: s.code,
  name: s.name,
  price: Math.min(...s.variants.map((v) => v.price)),
  category: s.category,
  description: s.description,
  fabric: '',
  work: '',
  pieces: '',
  sizes: '',
  image: px(s.images[0]),
  images: s.images.map(px),
  available: true,
  featured: !!s.featured,
  created_at: new Date(Date.parse(CREATED) + i * 60_000).toISOString(),
  variants: s.variants.map((v) => ({ available: true, mrp: null, ...v })),
  attributes: s.attributes,
  tags: s.tags,
  handmade: false,
  origin: s.attributes.Origin ?? 'Kashmir, India',
}));
