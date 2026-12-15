'use client';

import Image from 'next/image';
import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, Camera, Check, ChevronRight, Loader2, Plus, Star, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AdminApi } from '@/lib/admin-api';
import { FOOD_FIELDS, departmentOf } from '@/lib/departments';
import { prepareImage } from '@/lib/image-tools';
import { canSubmit, qualityChecks, qualityScore } from '@/lib/listing-quality';
import type { Category, Product, ProductInput } from '@/lib/types';
import { Btn, inr } from './kit';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free size'];
const CRAFTS = ['Aari', 'Sozni', 'Tilla', 'Kashida', 'Kani', 'Zari', 'Crewel', 'Thread work', 'Printed', 'Plain'];
const MAX_PHOTOS = 6;

function slugify(s: string) {
  return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

interface PhotoSlot {
  url: string;
  uploading?: boolean;
  warnings?: string[];
}

type Step = 0 | 1 | 2 | 3;
const STEPS = ['Photos', 'Details', 'Price & sizes', 'Review'];
const FOOD_STEPS = ['Photos', 'Details', 'Packs & price', 'Review'];

interface PackRow {
  label: string;
  price: string;
  mrp: string;
}

/**
 * Full-screen, step-by-step listing editor. Same component for sellers and the owner;
 * the owner also gets Bestseller / GI-certified switches.
 */
export function ProductEditor({
  api,
  product,
  categories,
  vendorId,
  isOwner,
  onClose,
  onSaved,
}: {
  api: AdminApi;
  product: Product | null;
  categories: Category[];
  vendorId?: string;
  isOwner: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [step, setStep] = useState<Step>(0);
  const [photos, setPhotos] = useState<PhotoSlot[]>(() =>
    (product?.images?.length ? product.images : product?.image ? [product.image] : []).map((url) => ({ url }))
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [f, setF] = useState({
    name: product?.name ?? '',
    category: product?.category ?? categories.find((c) => c.parent_slug)?.slug ?? categories[0]?.slug ?? '',
    craft: product?.craft ?? '',
    fabric: product?.fabric ?? '',
    work: product?.work ?? '',
    colour: product?.colour ?? '',
    pieces: product?.pieces ?? '',
    description: product?.description ?? '',
    price: product?.price ? String(product.price) : '',
    mrp: product?.mrp ? String(product.mrp) : '',
    sizes: (product?.sizes ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    available: product?.available ?? true,
    featured: product?.featured ?? false,
    gi: product?.gi_certified ?? false,
    code: product?.code ?? '',
  });
  const [packs, setPacks] = useState<PackRow[]>(() =>
    product?.variants?.length
      ? product.variants.map((v) => ({ label: v.label, price: String(v.price), mrp: v.mrp ? String(v.mrp) : '' }))
      : [{ label: '', price: '', mrp: '' }]
  );
  const [attrs, setAttrs] = useState<Record<string, string>>(() => ({ ...(product?.attributes ?? {}) }));
  const dept = departmentOf(categories, f.category);
  const isFood = dept === 'food';
  const steps = isFood ? FOOD_STEPS : STEPS;
  const validPacks = packs
    .map((p) => ({ label: p.label.trim(), price: Number(p.price) || 0, mrp: p.mrp ? Number(p.mrp) : null }))
    .filter((p) => p.label && p.price > 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  const images = photos.filter((p) => !p.uploading).map((p) => p.url);
  const price = isFood ? (validPacks.length ? Math.min(...validPacks.map((p) => p.price)) : 0) : Number(f.price) || 0;
  const checks = useMemo(
    () =>
      qualityChecks({
        name: f.name,
        description: f.description,
        images,
        price,
        fabric: f.fabric,
        work: f.work || f.craft,
        sizes: f.sizes.join(', '),
        category: f.category,
        department: dept,
        variants: validPacks,
        attributes: attrs,
      }),
    [f, images, price, dept, validPacks, attrs]
  );
  const score = qualityScore(checks);
  const uploading = photos.some((p) => p.uploading);

  async function addFiles(files: FileList | null) {
    if (!files) return;
    setPhotoError(null);
    const room = MAX_PHOTOS - photos.length;
    const list = Array.from(files).slice(0, room);
    if (files.length > room) setPhotoError(`You can add up to ${MAX_PHOTOS} photos.`);
    for (const file of list) {
      let prepared: Awaited<ReturnType<typeof prepareImage>>;
      try {
        prepared = await prepareImage(file);
      } catch (e) {
        setPhotoError(e instanceof Error ? e.message : 'This photo could not be used.');
        continue;
      }
      const temp = prepared.previewUrl;
      setPhotos((p) => [...p, { url: temp, uploading: true, warnings: prepared.warnings }]);
      try {
        const url = await api.uploadImage(prepared.blob, prepared.ext);
        setPhotos((p) => p.map((x) => (x.url === temp ? { url, warnings: prepared.warnings } : x)));
      } catch (e) {
        setPhotos((p) => p.filter((x) => x.url !== temp));
        setPhotoError(e instanceof Error ? e.message : 'Upload failed. Try again.');
      }
    }
  }

  function validateStep(s: Step): string | null {
    if (s === 0 && images.length === 0) return 'Add at least one photo.';
    if (s === 1) {
      if (!f.name.trim()) return 'Add a title.';
      if (!f.category) return 'Choose a category.';
    }
    if (s === 2 && isFood) {
      if (!validPacks.length) return 'Add at least one pack size with a price, e.g. 1 g – ₹650.';
      if (validPacks.some((p) => p.mrp !== null && p.mrp < p.price)) return 'MRP must be equal to or higher than the pack price.';
      if (new Set(validPacks.map((p) => p.label.toLowerCase())).size !== validPacks.length) return 'Each pack size must be different.';
      return null;
    }
    if (s === 2) {
      if (!(price > 0)) return 'Enter a price.';
      if (f.mrp && Number(f.mrp) < price) return 'MRP must be equal to or higher than the selling price.';
    }
    return null;
  }

  function next() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(3, s + 1) as Step);
  }

  async function save() {
    for (const s of [0, 1, 2] as Step[]) {
      const err = validateStep(s);
      if (err) {
        setError(err);
        setStep(s);
        return;
      }
    }
    setSaving(true);
    setError(null);
    const code = (f.code.trim() || `KS-${Date.now().toString(36).toUpperCase().slice(-5)}`).toUpperCase();
    const input: ProductInput = {
      name: f.name.trim(),
      slug: product?.slug ?? `${slugify(f.name)}-${code.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      code,
      price,
      mrp: isFood ? null : f.mrp ? Number(f.mrp) : null,
      category: f.category,
      variants: isFood ? validPacks.map((v) => ({ ...v, available: true })) : [],
      attributes: isFood
        ? Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v))
        : product?.attributes ?? {},
      description: f.description.trim(),
      fabric: isFood ? '' : f.fabric.trim(),
      work: isFood ? '' : f.work.trim() || (f.craft ? `${f.craft} work` : ''),
      craft: isFood ? '' : f.craft,
      colour: isFood ? '' : f.colour.trim(),
      pieces: isFood ? '' : f.pieces.trim(),
      sizes: isFood ? '' : f.sizes.join(', '),
      image: images[0],
      images,
      available: f.available,
      featured: isOwner ? f.featured : false,
      ...(isOwner ? { gi_certified: f.gi } : {}),
    };
    try {
      await api.saveProduct(input, { id: product?.id, vendorId });
      onSaved(
        isOwner && !vendorId
          ? product ? 'Product updated' : 'Product added and live'
          : product?.is_listed
            ? 'Changes sent for review. The listing is hidden until approved.'
            : 'Submitted for review. You will see it go live here.'
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  }

  const input = 'h-12 w-full rounded-xl border bg-card px-3.5 text-[15px] outline-none focus:border-foreground';
  const label = 'mb-1.5 block text-sm font-semibold';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[hsl(40_20%_96%)]" role="dialog" aria-modal="true" aria-label={product ? 'Edit listing' : 'New listing'}>
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-card px-2 sm:px-4">
        <button type="button" onClick={step === 0 ? onClose : () => setStep((s) => (s - 1) as Step)} className="rounded-full p-2 hover:bg-muted" aria-label={step === 0 ? 'Close' : 'Back'}>
          {step === 0 ? <X className="h-5 w-5" aria-hidden /> : <ArrowLeft className="h-5 w-5" aria-hidden />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold">{product ? 'Edit listing' : 'New listing'}</p>
          <p className="text-xs text-muted-foreground">
            Step {step + 1} of 4 · {steps[step]}
          </p>
        </div>
        <span className={cn('rounded-full px-2.5 py-1 text-xs font-bold', score >= 80 ? 'bg-success/10 text-success' : score >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-muted')}>
          Quality {score}%
        </span>
      </header>
      <div className="h-1 shrink-0 bg-muted">
        <div className="h-full bg-primary transition-all duration-300" style={{ width: `${((step + 1) / 4) * 100}%` }} />
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-4 py-5 lg:grid lg:max-w-5xl lg:grid-cols-[1fr_300px] lg:gap-8">
          <div className="space-y-5">
            {step === 0 && (
              <section>
                <h2 className="text-lg font-bold">Add photos</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {isFood
                    ? `Up to ${MAX_PHOTOS}. The product close up first, then the sealed pack, then the label showing packing and best-before dates.`
                    : `Up to ${MAX_PHOTOS}. Front first, then back, then an embroidery close-up. Daylight, plain background, portrait.`}
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  {photos.map((p, i) => (
                    <div key={p.url} className="relative aspect-[3/4] overflow-hidden rounded-xl border bg-muted">
                      <Image src={p.url} alt={`Photo ${i + 1}`} fill sizes="200px" className={cn('object-cover', p.uploading && 'opacity-50')} unoptimized />
                      {p.uploading && <Loader2 className="absolute inset-0 m-auto h-6 w-6 animate-spin" aria-label="Uploading" />}
                      {i === 0 && !p.uploading && <span className="absolute left-1.5 top-1.5 rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-bold text-background">COVER</span>}
                      {!!p.warnings?.length && !p.uploading && (
                        <span className="absolute bottom-1.5 left-1.5 rounded-md bg-amber-400 p-1" title={p.warnings.join(' ')}>
                          <AlertTriangle className="h-3 w-3" aria-label={p.warnings.join(' ')} />
                        </span>
                      )}
                      {!p.uploading && (
                        <div className="absolute right-1.5 top-1.5 flex flex-col gap-1">
                          <button type="button" onClick={() => setPhotos((ps) => ps.filter((x) => x.url !== p.url))} className="rounded-full bg-white/90 p-1.5 shadow" aria-label={`Remove photo ${i + 1}`}>
                            <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          {i > 0 && (
                            <button type="button" onClick={() => setPhotos((ps) => [p, ...ps.filter((x) => x.url !== p.url)])} className="rounded-full bg-white/90 p-1.5 shadow" aria-label={`Make photo ${i + 1} the cover`}>
                              <Star className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {photos.length < MAX_PHOTOS && (
                    <button type="button" onClick={() => fileRef.current?.click()} className="press flex aspect-[3/4] flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed bg-card text-sm font-medium text-muted-foreground hover:border-foreground/40">
                      <Camera className="h-6 w-6" aria-hidden />
                      Add photo
                    </button>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple className="hidden" onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />
                {photoError && <p role="alert" className="mt-3 text-sm text-destructive">{photoError}</p>}
                {photos.some((p) => p.warnings?.length) && (
                  <ul className="mt-3 space-y-1 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                    {Array.from(new Set(photos.flatMap((p) => p.warnings ?? []))).map((w) => (
                      <li key={w} className="flex gap-1.5"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> {w}</li>
                    ))}
                  </ul>
                )}
                <p className="mt-3 text-xs text-muted-foreground">Photos are resized and their hidden location data is removed before upload.</p>
              </section>
            )}

            {step === 1 && (
              <section className="space-y-4">
                <h2 className="text-lg font-bold">Describe it</h2>
                <div>
                  <label className={label} htmlFor="pe-name">Title</label>
                  <input id="pe-name" className={input} value={f.name} maxLength={110} onChange={(e) => set('name', e.target.value)} placeholder={isFood ? 'Pampore Mongra Saffron (Kesar), Grade A1' : 'Aari Embroidered Cotton Suit, Maroon, 3-Piece'} />
                  <p className="mt-1 flex justify-between text-xs text-muted-foreground">
                    <span>{isFood ? 'Product + grade + origin' : 'Craft + fabric + product + colour'}</span>
                    <span className={cn(f.name.length > 0 && f.name.length < 20 && 'text-destructive')}>{f.name.length}/110</span>
                  </p>
                </div>
                <div>
                  <label className={label} htmlFor="pe-cat">Category</label>
                  <select id="pe-cat" className={input} value={f.category} onChange={(e) => set('category', e.target.value)}>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.parent_slug ? `— ${c.name}` : c.name}</option>
                    ))}
                  </select>
                </div>
                {isFood ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {FOOD_FIELDS.map((ff) => (
                      <div key={ff.key} className={ff.key === 'Ingredients' ? 'sm:col-span-2' : undefined}>
                        <label className={label} htmlFor={`pe-a-${ff.key}`}>
                          {ff.key}
                          {ff.required && <span className="font-normal text-muted-foreground"> (required)</span>}
                        </label>
                        <input id={`pe-a-${ff.key}`} className={input} value={attrs[ff.key] ?? ''} onChange={(e) => setAttrs((a) => ({ ...a, [ff.key]: e.target.value }))} placeholder={ff.placeholder} />
                      </div>
                    ))}
                  </div>
                ) : (
                <>
                <div>
                  <p className={label}>Craft</p>
                  <div className="flex flex-wrap gap-2">
                    {CRAFTS.map((c) => (
                      <button key={c} type="button" onClick={() => set('craft', f.craft === c ? '' : c)} className={cn('press rounded-full border px-3.5 py-2 text-sm', f.craft === c ? 'border-foreground bg-foreground text-background' : 'bg-card')}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={label} htmlFor="pe-fabric">Fabric</label>
                    <input id="pe-fabric" className={input} value={f.fabric} onChange={(e) => set('fabric', e.target.value)} placeholder="Cotton silk" />
                  </div>
                  <div>
                    <label className={label} htmlFor="pe-colour">Colour</label>
                    <input id="pe-colour" className={input} value={f.colour} onChange={(e) => set('colour', e.target.value)} placeholder="Maroon" />
                  </div>
                  <div>
                    <label className={label} htmlFor="pe-work">Work details</label>
                    <input id="pe-work" className={input} value={f.work} onChange={(e) => set('work', e.target.value)} placeholder="Aari vines on neckline and sleeves" />
                  </div>
                  <div>
                    <label className={label} htmlFor="pe-pieces">In the set</label>
                    <input id="pe-pieces" className={input} value={f.pieces} onChange={(e) => set('pieces', e.target.value)} placeholder="Kurta, trousers, dupatta" />
                  </div>
                </div>
                </>
                )}
                <div>
                  <label className={label} htmlFor="pe-desc">Description</label>
                  <textarea id="pe-desc" rows={5} className="w-full rounded-xl border bg-card p-3.5 text-[15px] outline-none focus:border-foreground" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder={isFood ? 'Taste and aroma, harvest, grade, how to use it.' : 'How it feels, how it fits, how long the embroidery took, how to care for it.'} />
                  <p className="mt-1 text-right text-xs text-muted-foreground">{f.description.trim().length} characters{f.description.trim().length < 80 && ' · aim for 80+'}</p>
                </div>
              </section>
            )}

            {step === 2 && isFood && (
              <section className="space-y-5">
                <h2 className="text-lg font-bold">Pack sizes and price</h2>
                <p className="-mt-3 text-sm text-muted-foreground">Each pack gets its own price. Buyers pick a pack on the product page.</p>
                <div className="space-y-2.5">
                  <div className="grid grid-cols-[1fr_1fr_1fr_2.5rem] gap-2 px-1 text-xs font-semibold text-muted-foreground">
                    <span>Pack</span><span>Price (₹)</span><span>MRP (optional)</span><span />
                  </div>
                  {packs.map((row, i) => (
                    <div key={i} className="grid grid-cols-[1fr_1fr_1fr_2.5rem] gap-2">
                      <input aria-label={`Pack ${i + 1} size`} className={input} value={row.label} onChange={(e) => setPacks((ps) => ps.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder={i === 0 ? '1 g' : '2 g'} />
                      <input aria-label={`Pack ${i + 1} price`} inputMode="numeric" className={input} value={row.price} onChange={(e) => setPacks((ps) => ps.map((x, j) => (j === i ? { ...x, price: e.target.value.replace(/[^0-9]/g, '') } : x)))} placeholder="650" />
                      <input aria-label={`Pack ${i + 1} MRP`} inputMode="numeric" className={input} value={row.mrp} onChange={(e) => setPacks((ps) => ps.map((x, j) => (j === i ? { ...x, mrp: e.target.value.replace(/[^0-9]/g, '') } : x)))} placeholder="—" />
                      <button type="button" disabled={packs.length === 1} onClick={() => setPacks((ps) => ps.filter((_, j) => j !== i))} className="flex h-12 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted disabled:opacity-30" aria-label={`Remove pack ${i + 1}`}>
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ))}
                  {packs.length < 6 && (
                    <button type="button" onClick={() => setPacks((ps) => [...ps, { label: '', price: '', mrp: '' }])} className="press inline-flex items-center gap-1.5 rounded-xl border border-dashed px-3.5 py-2.5 text-sm font-medium hover:border-foreground/40">
                      <Plus className="h-4 w-4" aria-hidden /> Add pack size
                    </button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Use clear units: g, kg, ml, pieces. Only add an MRP you have genuinely sold at.</p>
                <Toggle label="In stock" hint="Turn off when sold out. Buyers can still enquire." checked={f.available} onChange={(v) => set('available', v)} />
                <div>
                  <label className={label} htmlFor="pe-code-f">Product code (optional)</label>
                  <input id="pe-code-f" className={input} value={f.code} onChange={(e) => set('code', e.target.value)} placeholder="Auto-generated if empty" disabled={!!product} />
                </div>
                {isOwner && (
                  <div className="space-y-3 rounded-2xl border bg-card p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Owner only</p>
                    <Toggle label="Bestseller" hint="Shows a badge and features it on the home page." checked={f.featured} onChange={(v) => set('featured', v)} />
                    <Toggle label="GI certified" hint="Only with a GI certificate on file (e.g. Kashmir Saffron GI). This is a legal claim." checked={f.gi} onChange={(v) => set('gi', v)} />
                  </div>
                )}
              </section>
            )}

            {step === 2 && !isFood && (
              <section className="space-y-5">
                <h2 className="text-lg font-bold">Price, sizes and stock</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={label} htmlFor="pe-price">Selling price (₹)</label>
                    <input id="pe-price" inputMode="numeric" className={input} value={f.price} onChange={(e) => set('price', e.target.value.replace(/[^0-9]/g, ''))} placeholder="5450" />
                  </div>
                  <div>
                    <label className={label} htmlFor="pe-mrp">MRP (optional)</label>
                    <input id="pe-mrp" inputMode="numeric" className={input} value={f.mrp} onChange={(e) => set('mrp', e.target.value.replace(/[^0-9]/g, ''))} placeholder="6500" />
                  </div>
                </div>
                <p className="-mt-2 text-xs text-muted-foreground">Only add an MRP you have genuinely sold at. Fake discounts are against consumer law.</p>
                <div>
                  <p className={label}>Sizes available</p>
                  <div className="flex flex-wrap gap-2">
                    {SIZES.map((s) => {
                      const on = f.sizes.includes(s);
                      return (
                        <button key={s} type="button" onClick={() => set('sizes', on ? f.sizes.filter((x) => x !== s) : [...f.sizes, s].sort((a, b) => SIZES.indexOf(a) - SIZES.indexOf(b)))} className={cn('press h-11 min-w-[3.25rem] rounded-xl border px-3 text-sm font-medium', on ? 'border-foreground bg-foreground text-background' : 'bg-card')}>
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Toggle label="In stock" hint="Turn off when sold out. Buyers can still enquire." checked={f.available} onChange={(v) => set('available', v)} />
                <div>
                  <label className={label} htmlFor="pe-code">Product code (optional)</label>
                  <input id="pe-code" className={input} value={f.code} onChange={(e) => set('code', e.target.value)} placeholder="Auto-generated if empty" disabled={!!product} />
                </div>
                {isOwner && (
                  <div className="space-y-3 rounded-2xl border bg-card p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Owner only</p>
                    <Toggle label="Bestseller" hint="Shows a badge and features it on the home page." checked={f.featured} onChange={(v) => set('featured', v)} />
                    <Toggle label="GI certified" hint="Only with a GI certificate on file. This is a legal claim." checked={f.gi} onChange={(v) => set('gi', v)} />
                  </div>
                )}
              </section>
            )}

            {step === 3 && (
              <section className="space-y-4">
                <h2 className="text-lg font-bold">Check and submit</h2>
                <div className="flex gap-4 rounded-2xl border bg-card p-3">
                  <span className="relative h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {images[0] && <Image src={images[0]} alt="" fill sizes="96px" className="object-cover" unoptimized />}
                  </span>
                  <div className="min-w-0 py-1">
                    <p className="line-clamp-2 font-semibold">{f.name || 'Untitled'}</p>
                    <p className="mt-1 font-bold">{price ? `${isFood && validPacks.length > 1 ? 'From ' : ''}${inr(price)}` : '—'}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{isFood ? [attrs.Grade, attrs.Origin].filter(Boolean).join(' · ') : [f.craft, f.fabric, f.colour].filter(Boolean).join(' · ')}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {isFood ? validPacks.map((v) => `${v.label} ₹${v.price}`).join(' · ') || 'No packs' : f.sizes.join(', ') || 'No sizes'} · {images.length} photo{images.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <div className="lg:hidden">
                  <Checklist checks={checks} score={score} />
                </div>
                {!isOwner && (
                  <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                    Our team reviews every listing, usually within 24 hours. If something needs fixing, you will see the reason on your Listings page.
                    {isFood && ' Food listings also need your FSSAI licence number in My store.'}
                  </p>
                )}
              </section>
            )}

            {error && <p role="alert" className="rounded-xl bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">{error}</p>}
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-4">
              <Checklist checks={checks} score={score} />
            </div>
          </aside>
        </div>
      </div>

      <footer className="pb-safe shrink-0 border-t bg-card px-4 py-3">
        <div className="mx-auto flex max-w-2xl gap-2.5 lg:max-w-5xl">
          {step > 0 && (
            <Btn variant="outline" onClick={() => setStep((s) => (s - 1) as Step)} className="h-12 px-5">
              Back
            </Btn>
          )}
          {step < 3 ? (
            <Btn onClick={next} disabled={uploading} className="h-12 flex-1">
              {uploading ? 'Uploading photos…' : 'Continue'} <ChevronRight className="h-4 w-4" aria-hidden />
            </Btn>
          ) : (
            <Btn variant="good" onClick={() => void save()} disabled={saving || uploading || !canSubmit(checks)} className="h-12 flex-1">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
              {isOwner && !vendorId ? (product ? 'Save changes' : 'Publish') : product ? 'Save & resubmit' : 'Submit for review'}
            </Btn>
          )}
        </div>
      </footer>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn('relative h-7 w-12 shrink-0 rounded-full transition', checked ? 'bg-success' : 'bg-muted-foreground/30')}
      >
        <span className={cn('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </label>
  );
}

export function Checklist({ checks, score }: { checks: ReturnType<typeof qualityChecks>; score: number }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">Listing quality</p>
        <span className="text-sm font-bold tabular-nums">{score}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn('h-full rounded-full transition-all duration-500', score >= 80 ? 'bg-success' : score >= 50 ? 'bg-amber-500' : 'bg-destructive')} style={{ width: `${score}%` }} />
      </div>
      <ul className="mt-3 space-y-2">
        {checks.map((c) => (
          <li key={c.id} className="flex gap-2 text-sm">
            <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full', c.ok ? 'bg-success text-white' : 'border-2 border-muted-foreground/30')}>
              {c.ok && <Check className="h-2.5 w-2.5" aria-hidden />}
            </span>
            <span>
              <span className={cn(c.ok ? 'text-foreground' : 'font-medium')}>{c.label}</span>
              {!c.ok && <span className="block text-xs text-muted-foreground">{c.hint}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
