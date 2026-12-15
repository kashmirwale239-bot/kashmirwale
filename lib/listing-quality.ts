/**
 * Automatic listing checks, shown to vendors while they write a listing and to the owner
 * in the review queue. Weighted so the score reflects what actually sells.
 */
export interface QualityInput {
  name: string;
  description: string;
  images: string[];
  price: number;
  fabric: string;
  work: string;
  sizes: string;
  category: string;
  /** 'food' switches the clothing checks (fabric, sizes) for food ones (details, pack sizes). */
  department?: string;
  variants?: { label: string; price: number }[];
  attributes?: Record<string, string>;
}

export interface QualityCheck {
  id: string;
  label: string;
  ok: boolean;
  weight: number;
  hint: string;
}

const BANNED = /\b(best|cheapest|100%|original|guaranteed|sale|offer|free)\b|!!|[\u{1F300}-\u{1FAFF}]/iu;

export function qualityChecks(p: QualityInput): QualityCheck[] {
  const name = p.name.trim();
  if (p.department === 'food') {
    const a = p.attributes ?? {};
    const packs = (p.variants ?? []).filter((v) => v.label.trim() && v.price > 0);
    return [
      { id: 'photo', label: 'At least one photo', ok: p.images.length >= 1, weight: 25, hint: 'Listings need a photo to go live.' },
      { id: 'photos3', label: '3 or more photos', ok: p.images.length >= 3, weight: 10, hint: 'Show the pack, the product close up, and the label with dates.' },
      { id: 'title', label: 'Clear title (20–110 characters)', ok: name.length >= 20 && name.length <= 110, weight: 15, hint: 'Product + grade + origin, e.g. “Pampore Mongra Saffron, Grade A1”.' },
      { id: 'clean', label: 'No hype words or emojis in title', ok: !!name && !BANNED.test(name), weight: 5, hint: 'Avoid “best”, “100% pure”, “sale”, “!!” and emojis.' },
      { id: 'desc', label: 'Description of 80+ characters', ok: p.description.trim().length >= 80, weight: 10, hint: 'Taste, grade, harvest, how to use it.' },
      { id: 'packs', label: 'Pack sizes with prices', ok: packs.length >= 1, weight: 15, hint: 'Add at least one pack, e.g. “1 g – ₹650”.' },
      { id: 'food', label: 'Shelf life, ingredients and storage', ok: !!a['Shelf life']?.trim() && !!a.Ingredients?.trim() && !!a.Storage?.trim(), weight: 15, hint: 'Required on food listings in India (FSSAI labelling).' },
      { id: 'price', label: 'Realistic price', ok: p.price >= 20 && p.price <= 500000, weight: 5, hint: 'Price looks unusual. Check for a typo.' },
    ];
  }
  return [
    { id: 'photo', label: 'At least one photo', ok: p.images.length >= 1, weight: 25, hint: 'Listings need a photo to go live.' },
    { id: 'photos3', label: '3 or more photos', ok: p.images.length >= 3, weight: 15, hint: 'Add front, back and an embroidery close-up. Buyers zoom in.' },
    { id: 'title', label: 'Clear title (20–110 characters)', ok: name.length >= 20 && name.length <= 110, weight: 15, hint: 'Craft + fabric + product + colour, e.g. “Aari Embroidered Cotton Suit, Maroon”.' },
    { id: 'clean', label: 'No hype words or emojis in title', ok: !!name && !BANNED.test(name), weight: 5, hint: 'Avoid “best”, “100% original”, “sale”, “!!” and emojis.' },
    { id: 'desc', label: 'Description of 80+ characters', ok: p.description.trim().length >= 80, weight: 15, hint: 'Describe the fabric, the work, the fit and what is in the set.' },
    { id: 'fabric', label: 'Fabric and work filled in', ok: !!p.fabric.trim() && !!p.work.trim(), weight: 10, hint: 'Shoppers filter by fabric and craft.' },
    { id: 'sizes', label: 'Sizes listed', ok: !!p.sizes.trim(), weight: 10, hint: 'Pick the sizes you can deliver, or “Free size”.' },
    { id: 'price', label: 'Realistic price', ok: p.price >= 300 && p.price <= 500000, weight: 5, hint: 'Price looks unusual. Check for a typo.' },
  ];
}

export function qualityScore(checks: QualityCheck[]) {
  const total = checks.reduce((s, c) => s + c.weight, 0);
  return Math.round((checks.filter((c) => c.ok).reduce((s, c) => s + c.weight, 0) / total) * 100);
}

export function canSubmit(checks: QualityCheck[]) {
  return checks.find((c) => c.id === 'photo')?.ok && checks.find((c) => c.id === 'title')?.ok !== false;
}
