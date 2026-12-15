import type { Category, Department } from './types';

/** A category's department, inherited from its parent when not set on the category itself. */
export function departmentOf(categories: Pick<Category, 'slug' | 'parent_slug' | 'department'>[], slug: string): Department {
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  let c = bySlug.get(slug);
  for (let i = 0; c && i < 4; i++) {
    if (c.department && c.department !== 'clothing') return c.department as Department;
    c = c.parent_slug ? bySlug.get(c.parent_slug) : undefined;
  }
  return 'clothing';
}

/** Food details every food listing should carry (FSSAI labelling basics). */
export const FOOD_FIELDS = [
  { key: 'Grade', placeholder: 'Mongra A1 / Paper-shell large', required: false },
  { key: 'Ingredients', placeholder: '100% saffron stigmas', required: true },
  { key: 'Shelf life', placeholder: '24 months', required: true },
  { key: 'Storage', placeholder: 'Cool, dark, airtight', required: true },
  { key: 'Origin', placeholder: 'Pampore, Kashmir', required: false },
] as const;
