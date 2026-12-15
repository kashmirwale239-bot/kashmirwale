'use client';

import { useState } from 'react';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import type { AdminApi } from '@/lib/admin-api';
import type { Category, Product } from '@/lib/types';
import { showSnackbar } from '@/components/store/snackbar';
import { Btn, Card, Empty, PageHeader, Thumb } from './kit';

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function CategoryEditor({ api, categories, products, onChanged }: { api: AdminApi; categories: Category[]; products: Product[]; onChanged: (m: string) => void }) {
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const top = categories.filter((c) => !c.parent_slug);
  const count = (slug: string) => products.filter((p) => p.category === slug).length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Categories"
        subtitle="Departments and collections shown in the store menu. Add new Kashmiri product types here."
        action={<Btn size="sm" onClick={() => setEditing('new')}><Plus className="h-4 w-4" aria-hidden /> Add</Btn>}
      />
      {categories.length === 0 ? (
        <Empty icon={FolderTree} title="No categories yet" text="Create a department such as “Kashmiri Suits”, then collections inside it." />
      ) : (
        <div className="space-y-4">
          {top.map((t) => (
            <Card key={t.id} className="p-3">
              <Row c={t} n={count(t.slug)} onEdit={() => setEditing(t)} />
              <div className="ml-6 mt-1 border-l pl-3">
                {categories.filter((c) => c.parent_slug === t.slug).map((c) => (
                  <Row key={c.id} c={c} n={count(c.slug)} onEdit={() => setEditing(c)} />
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
      {editing && (
        <Editor
          category={editing === 'new' ? null : editing}
          parents={top.filter((t) => editing === 'new' || t.id !== editing.id)}
          onClose={() => setEditing(null)}
          onSave={async (input, id) => { await api.saveCategory(input, id); setEditing(null); onChanged(id ? 'Category updated' : 'Category added'); }}
          onDelete={async (c) => {
            if (!confirm(`Delete “${c.name}”?`)) return;
            try { await api.removeCategory(c.id); setEditing(null); onChanged('Category deleted'); } catch (e) { showSnackbar(e instanceof Error ? e.message : 'Could not delete'); }
          }}
        />
      )}
    </div>
  );
}

function Row({ c, n, onEdit }: { c: Category; n: number; onEdit: () => void }) {
  return (
    <div className="flex items-center gap-3 py-1.5">
      <Thumb src={c.image} className="h-10 w-10 rounded-full" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{c.name}</p>
        <p className="text-xs text-muted-foreground">/c/{c.slug} · {n} products</p>
      </div>
      <button type="button" onClick={onEdit} className="rounded-full p-2 hover:bg-muted" aria-label={`Edit ${c.name}`}><Pencil className="h-4 w-4" aria-hidden /></button>
    </div>
  );
}

function Editor({ category, parents, onClose, onSave, onDelete }: {
  category: Category | null; parents: Category[]; onClose: () => void;
  onSave: (input: { slug: string; name: string; description: string; image: string; sort_order: number; parent_slug: string | null; seo_title: string; seo_intro: string }, id?: string) => Promise<void>;
  onDelete: (c: Category) => Promise<void>;
}) {
  const [f, setF] = useState({
    name: category?.name ?? '', slug: category?.slug ?? '', description: category?.description ?? '', image: category?.image ?? '',
    sort_order: String(category?.sort_order ?? 10), parent_slug: category?.parent_slug ?? '', seo_title: category?.seo_title ?? '', seo_intro: category?.seo_intro ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = 'h-11 w-full rounded-xl border bg-card px-3 text-[15px] outline-none focus:border-foreground';
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));

  async function submit() {
    if (!f.name.trim()) return setError('Name is required.');
    setBusy(true);
    setError(null);
    try {
      await onSave({
        name: f.name.trim(), slug: f.slug.trim() || slugify(f.name), description: f.description.trim(), image: f.image.trim(),
        sort_order: Number(f.sort_order) || 0, parent_slug: f.parent_slug || null, seo_title: f.seo_title.trim(), seo_intro: f.seo_intro.trim(),
      }, category?.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <div className="border-b px-4 py-3"><SheetTitle className="text-base">{category ? 'Edit category' : 'New category'}</SheetTitle></div>
        <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
          <label className="block text-sm font-semibold">Name<input className={`${input} mt-1.5`} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Pashmina Shawls" /></label>
          <label className="block text-sm font-semibold">Link<input className={`${input} mt-1.5`} value={f.slug} onChange={(e) => set('slug', e.target.value)} placeholder={slugify(f.name) || 'pashmina-shawls'} disabled={!!category} /></label>
          <label className="block text-sm font-semibold">Inside department
            <select className={`${input} mt-1.5`} value={f.parent_slug} onChange={(e) => set('parent_slug', e.target.value)}>
              <option value="">None (top-level department)</option>
              {parents.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Short description<textarea rows={2} className="mt-1.5 w-full rounded-xl border bg-card p-3 text-[15px] outline-none focus:border-foreground" value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
          <label className="block text-sm font-semibold">Cover image URL<input className={`${input} mt-1.5`} value={f.image} onChange={(e) => set('image', e.target.value)} placeholder="https://…" /></label>
          <label className="block text-sm font-semibold">Order in menu<input inputMode="numeric" className={`${input} mt-1.5`} value={f.sort_order} onChange={(e) => set('sort_order', e.target.value.replace(/[^0-9]/g, ''))} /></label>
          <div className="rounded-2xl border bg-muted/40 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Search engines</p>
            <label className="mt-2 block text-sm font-semibold">Page title<input className={`${input} mt-1.5`} value={f.seo_title} maxLength={70} onChange={(e) => set('seo_title', e.target.value)} placeholder="Pashmina Shawls Online: GI-Certified from Kashmir" /></label>
            <p className="mt-1 text-right text-xs text-muted-foreground">{f.seo_title.length}/60 ideal</p>
            <label className="block text-sm font-semibold">Intro text (shown on the page)<textarea rows={4} className="mt-1.5 w-full rounded-xl border bg-card p-3 text-[15px] outline-none focus:border-foreground" value={f.seo_intro} onChange={(e) => set('seo_intro', e.target.value)} placeholder="2–4 sentences describing this category for shoppers and Google." /></label>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <div className="pb-safe flex gap-2 border-t p-3">
          {category && <Btn variant="danger" className="h-12" onClick={() => void onDelete(category)} aria-label="Delete category"><Trash2 className="h-4 w-4" aria-hidden /></Btn>}
          <Btn className="h-12 flex-1" disabled={busy} onClick={() => void submit()}>{category ? 'Save' : 'Add category'}</Btn>
        </div>
      </SheetContent>
    </Sheet>
  );
}
