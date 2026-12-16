'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, Boxes, Check, Clock, Copy, Eye, EyeOff, LayoutDashboard, Lightbulb, Pencil, Plus, Share2, ShoppingBag, Store, Trash2,
} from 'lucide-react';
import { type Account, type AdminApi, type Order, type StoreSettings, listingStatus } from '@/lib/admin-api';
import { siteConfig } from '@/lib/site-config';
import type { Category, Product } from '@/lib/types';
import { showSnackbar } from '@/components/store/snackbar';
import { AdminShell, type NavItem } from './shell';
import { Btn, Card, Chip, DailyBars, Empty, ErrorBanner, ListSkeleton, PageHeader, Segmented, StatCard, Thumb, inr, timeAgo } from './kit';
import { OrdersView } from './orders-view';
import { ProtectOrdersView } from './protect-orders';
import type { ProtectOrder } from '@/lib/protect';
import { ProductEditor } from './product-editor';

type Tab = 'home' | 'listings' | 'add' | 'orders' | 'store';

export function VendorPanel({ api, me, onSignOut, banner }: { api: AdminApi; me: Account; onSignOut: () => void; banner?: React.ReactNode }) {
  if (me.status !== 'approved') return <Waiting me={me} onSignOut={onSignOut} banner={banner} />;
  return <Approved api={api} me={me} onSignOut={onSignOut} banner={banner} />;
}

function Approved({ api, me, onSignOut, banner }: { api: AdminApi; me: Account; onSignOut: () => void; banner?: React.ReactNode }) {
  const [tab, setTab] = useState<Tab>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [protect, setProtect] = useState<ProtectOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ product: Product | null } | null>(null);
  const [account, setAccount] = useState(me);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, c, o, k] = await Promise.all([api.listProducts(me.id), api.listCategories(), api.listOrders(me.id), api.listProtectOrders(me.id)]);
      setProtect(k);
      setProducts(p);
      setCategories(c);
      setOrders(o);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, [api, me.id]);

  useEffect(() => { void load(); }, [load]);

  const done = (m: string) => { showSnackbar(m); void load(); };
  const changes = products.filter((p) => listingStatus(p) === 'changes');
  const newOrders = protect.filter((o) => (o.status === 'placed' || o.status === 'confirmed') && !(o.payment_method === 'online' && o.payment_status === 'pending'));
  const storeUrl = `${siteConfig.url}/store/${account.store_slug ?? ''}`;

  const nav: NavItem<Tab>[] = [
    { id: 'home', label: 'Home', icon: LayoutDashboard },
    { id: 'listings', label: 'Listings', icon: Boxes, badge: changes.length },
    { id: 'add', label: 'Add product', icon: Plus, primary: true },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: newOrders.length },
    { id: 'store', label: 'My store', icon: Store },
  ];

  const navigate = (t: Tab) => (t === 'add' ? setEditing({ product: null }) : setTab(t));

  return (
    <AdminShell role="Seller" name={account.shop_name} nav={nav} active={tab} onNavigate={navigate} onSignOut={onSignOut} banner={banner}>
      {error && <div className="mb-4"><ErrorBanner message={error} onRetry={() => void load()} /></div>}

      {tab === 'home' && (
        <VendorHome loading={loading} me={account} products={products} orders={orders} changes={changes} storeUrl={storeUrl} go={navigate} onEdit={(p) => setEditing({ product: p })} />
      )}

      {tab === 'listings' && (
        <Listings
          loading={loading}
          products={products}
          onAdd={() => setEditing({ product: null })}
          onEdit={(p) => setEditing({ product: p })}
          onHide={async (p) => { await api.hide(p.id, me.id); done('Hidden from the store. Edit and resubmit to show it again.'); }}
          onDelete={async (p) => { if (!confirm(`Delete “${p.name}”? This cannot be undone.`)) return; await api.removeProduct(p.id); done('Listing deleted'); }}
        />
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          <PageHeader title="Orders" subtitle="Confirm, ship with tracking, and mark delivered. KashmirWale holds the buyer's payment and pays you after the return window." />
          {loading ? <ListSkeleton /> : (
            <>
              <ProtectOrdersView api={api} orders={protect} role="seller" onChanged={done} />
          <details className="rounded-2xl border bg-card p-3.5">
            <summary className="cursor-pointer text-sm font-semibold">WhatsApp enquiries ({orders.length})<span className="ml-2 text-xs font-normal text-muted-foreground">Buyers who tapped “Order on WhatsApp”</span></summary>
            <div className="mt-3">
                  <OrdersView api={api} orders={orders} showVendor={false} onChanged={done} />
                </div>
              </details>
            </>
          )}
        </div>
      )}

      {tab === 'store' && (
        <StoreSettingsForm
          me={account}
          storeUrl={storeUrl}
          onSave={async (s) => { await api.saveStore(me.id, s); setAccount((a) => ({ ...a, ...s })); showSnackbar('Store details saved'); }}
        />
      )}

      {editing && (
        <ProductEditor
          api={api}
          product={editing.product}
          categories={categories}
          vendorId={me.id}
          isOwner={false}
          onClose={() => setEditing(null)}
          onSaved={(m) => { setEditing(null); setTab('listings'); done(m); }}
        />
      )}
    </AdminShell>
  );
}

// ---------------------------------------------------------------- pending / rejected

function Waiting({ me, onSignOut, banner }: { me: Account; onSignOut: () => void; banner?: React.ReactNode }) {
  const rejected = me.status === 'rejected';
  const suspended = me.status === 'suspended';
  const steps = [
    { label: 'Account created', done: true },
    { label: 'Team checks your shop details', done: false, current: !rejected },
    { label: 'Add products and start selling', done: false },
  ];
  return (
    <div className="min-h-screen bg-[hsl(40_20%_96%)]">
      {banner}
      <div className="mx-auto flex max-w-md flex-col px-5 py-12">
        <p className="font-brand text-3xl font-semibold">{siteConfig.name}</p>
        <Card className="mt-6 p-6">
          {suspended ? (
            <>
              <AlertCircle className="h-10 w-10 text-destructive" aria-hidden />
              <h1 className="mt-3 text-xl font-bold">Your store is paused</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                The platform team has temporarily disabled your seller account, so your products are hidden from buyers. Nothing has been deleted. Contact the team on WhatsApp to find out what needs fixing; when your account is enabled again, every product comes back as it was.
              </p>
            </>
          ) : rejected ? (
            <>
              <AlertCircle className="h-10 w-10 text-destructive" aria-hidden />
              <h1 className="mt-3 text-xl font-bold">Your seller account was not approved</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                This can happen if we could not verify that your products are made in Kashmir. Message us with photos of your workshop or products and we will look again.
              </p>
            </>
          ) : (
            <>
              <Clock className="h-10 w-10 text-accent" aria-hidden />
              <h1 className="mt-3 text-xl font-bold">Welcome, {me.shop_name}!</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">We are reviewing your seller account. This usually takes less than a day. Sign in again later to start listing.</p>
              <ol className="mt-6 space-y-4">
                {steps.map((s, i) => (
                  <li key={s.label} className="flex items-center gap-3">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.done ? 'bg-success text-white' : s.current ? 'bg-amber-400 text-amber-950' : 'bg-muted text-muted-foreground'}`}>
                      {s.done ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
                    </span>
                    <span className={`text-sm ${s.current ? 'font-semibold' : ''}`}>{s.label}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-6 rounded-xl bg-muted p-3 text-sm">
                <p className="font-semibold">Get ready while you wait</p>
                <p className="mt-1 text-muted-foreground">Photograph 3–5 products in daylight: front, back and a close-up of the embroidery.</p>
              </div>
            </>
          )}
          <Btn variant="outline" className="mt-6 w-full" onClick={onSignOut}>Sign out</Btn>
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- home

function VendorHome({ loading, me, products, orders, changes, storeUrl, go, onEdit }: {
  loading: boolean; me: Account; products: Product[]; orders: Order[]; changes: Product[]; storeUrl: string; go: (t: Tab) => void; onEdit: (p: Product) => void;
}) {
  if (loading) return <ListSkeleton rows={6} />;
  const live = products.filter((p) => p.is_listed).length;
  const review = products.filter((p) => listingStatus(p) === 'review').length;
  const weekAgo = Date.now() - 7 * 86_400_000;
  const week = orders.filter((o) => new Date(o.created_at).getTime() >= weekAgo && o.status !== 'cancelled');
  const weekValue = week.filter((o) => o.kind === 'order').reduce((s, o) => s + o.unit_price * o.quantity, 0);
  const fewPhotos = products.filter((p) => (p.images?.length ?? 1) < 3).length;

  return (
    <div className="space-y-5">
      <PageHeader title={`Hello, ${me.shop_name}`} subtitle="Your shop at a glance." />

      {products.length === 0 && (
        <Card className="bg-primary p-5 text-primary-foreground">
          <p className="text-lg font-bold">List your first product</p>
          <p className="mt-1 text-sm opacity-80">It takes about 3 minutes. Have 3 good photos ready.</p>
          <Btn className="mt-4 bg-white text-foreground" onClick={() => go('add')}><Plus className="h-4 w-4" aria-hidden /> Add product</Btn>
        </Card>
      )}

      {changes.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5 p-4">
          <p className="flex items-center gap-2 font-semibold text-destructive"><AlertCircle className="h-4 w-4" aria-hidden /> {changes.length} listing{changes.length > 1 ? 's need' : ' needs'} changes</p>
          <ul className="mt-2 space-y-2">
            {changes.slice(0, 3).map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-xl bg-card p-2.5">
                <Thumb src={p.image} className="h-12 w-9" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="line-clamp-2 text-xs text-destructive">{p.review_note}</p>
                </div>
                <Btn size="sm" variant="outline" onClick={() => onEdit(p)}>Fix</Btn>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Orders, last 7 days" value={week.length} hint={inr(weekValue)} onClick={() => go('orders')} />
        <StatCard label="Live on store" value={live} tone={live ? 'good' : 'default'} onClick={() => go('listings')} />
        <StatCard label="In review" value={review} hint="Usually under 24h" onClick={() => go('listings')} />
        <StatCard label="New orders" value={orders.filter((o) => o.status === 'new').length} tone={orders.some((o) => o.status === 'new') ? 'warn' : 'default'} hint="Reply on WhatsApp" onClick={() => go('orders')} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-4">
          <p className="font-semibold">Your orders per day</p>
          <div className="mt-3"><DailyBars dates={orders.map((o) => o.created_at)} label="Your orders per day" /></div>
        </Card>
        <Card className="p-4">
          <p className="font-semibold">Share your store</p>
          <p className="mt-1 break-all text-xs text-muted-foreground">{storeUrl}</p>
          <div className="mt-3 flex gap-2">
            <Btn size="sm" variant="outline" onClick={() => { void navigator.clipboard?.writeText(storeUrl); showSnackbar('Store link copied'); }}><Copy className="h-4 w-4" aria-hidden /> Copy link</Btn>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Shop my Kashmiri collection: ${storeUrl}`)}`} target="_blank" rel="noopener noreferrer" className="press inline-flex h-9 items-center gap-1.5 rounded-xl bg-whatsapp px-3 text-[13px] font-semibold text-white">
              <Share2 className="h-4 w-4" aria-hidden /> WhatsApp status
            </a>
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <p className="flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4 text-accent" aria-hidden /> Tips to sell more</p>
        <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
          {fewPhotos > 0 && <li>• {fewPhotos} listing{fewPhotos > 1 ? 's have' : ' has'} fewer than 3 photos. Add a back view and an embroidery close-up.</li>}
          <li>• Reply to WhatsApp orders within an hour. Fast replies win most sales.</li>
          <li>• Mark sold-out items as out of stock so buyers can still ask about restocks.</li>
        </ul>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- listings

function Listings({ loading, products, onAdd, onEdit, onHide, onDelete }: {
  loading: boolean; products: Product[]; onAdd: () => void; onEdit: (p: Product) => void; onHide: (p: Product) => Promise<void>; onDelete: (p: Product) => Promise<void>;
}) {
  const [filter, setFilter] = useState<'all' | 'live' | 'review' | 'changes'>('all');
  const n = (f: typeof filter) => products.filter((p) => f === 'all' || listingStatus(p) === f).length;
  const list = products.filter((p) => filter === 'all' || listingStatus(p) === filter);

  return (
    <div className="space-y-4">
      <PageHeader title="Listings" subtitle={`${products.length} products`} action={<Btn size="sm" onClick={onAdd} className="hidden lg:inline-flex"><Plus className="h-4 w-4" aria-hidden /> Add product</Btn>} />
      <Segmented value={filter} onChange={setFilter} options={[
        { value: 'all', label: 'All', count: n('all') },
        { value: 'live', label: 'Live', count: n('live') },
        { value: 'review', label: 'In review', count: n('review') },
        { value: 'changes', label: 'Needs changes', count: n('changes') },
      ]} />
      {loading ? <ListSkeleton /> : list.length === 0 ? (
        <Empty icon={Boxes} title={products.length ? 'Nothing in this filter' : 'No listings yet'} text={products.length ? 'Try another filter.' : 'Add your first product. Our team reviews it before it goes live.'} action={!products.length ? <Btn onClick={onAdd}><Plus className="h-4 w-4" aria-hidden /> Add product</Btn> : undefined} />
      ) : (
        <div className="space-y-2.5">
          {list.map((p) => {
            const status = listingStatus(p);
            return (
              <Card key={p.id} className="p-3">
                <div className="flex gap-3">
                  <Thumb src={p.image} className="h-20 w-[60px]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 text-sm font-semibold">{p.name}</p>
                      <Chip kind="listing" value={status} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{p.code} · {p.available ? 'In stock' : 'Sold out'} · {timeAgo(p.created_at)}</p>
                    <p className="mt-1 text-sm font-bold tabular-nums">{inr(p.price)}</p>
                  </div>
                </div>
                {status === 'changes' && p.review_note && (
                  <p className="mt-2.5 rounded-lg bg-destructive/5 px-3 py-2 text-xs text-destructive"><span className="font-semibold">Reviewer: </span>{p.review_note}</p>
                )}
                {status === 'review' && <p className="mt-2.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Waiting for review. Usually under 24 hours.</p>}
                <div className="mt-2.5 flex gap-1.5 border-t pt-2.5">
                  <Btn size="sm" variant={status === 'changes' ? 'primary' : 'outline'} onClick={() => onEdit(p)}><Pencil className="h-3.5 w-3.5" aria-hidden /> {status === 'changes' ? 'Fix & resubmit' : 'Edit'}</Btn>
                  {status === 'live' && (
                    <>
                      <a href={`/p/${p.slug}`} target="_blank" rel="noopener noreferrer" className="press inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold hover:bg-muted"><Eye className="h-3.5 w-3.5" aria-hidden /> View</a>
                      <Btn size="sm" variant="ghost" onClick={() => void onHide(p)}><EyeOff className="h-3.5 w-3.5" aria-hidden /> Hide</Btn>
                    </>
                  )}
                  <button type="button" onClick={() => void onDelete(p)} className="ml-auto rounded-full p-2 text-destructive hover:bg-destructive/5" aria-label={`Delete ${p.name}`}><Trash2 className="h-4 w-4" aria-hidden /></button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- store settings

function StoreSettingsForm({ me, storeUrl, onSave }: { me: Account; storeUrl: string; onSave: (s: StoreSettings) => Promise<void> }) {
  const [s, setS] = useState<StoreSettings>({
    shop_name: me.shop_name, whatsapp_number: me.whatsapp_number, store_tagline: me.store_tagline ?? '', store_bio: me.store_bio ?? '', location: me.location ?? 'Srinagar, Kashmir',
    fssai_number: me.fssai_number ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = 'mt-1.5 h-12 w-full rounded-xl border bg-card px-3.5 text-[15px] outline-none focus:border-foreground';
  const set = (k: keyof StoreSettings, v: string) => setS((x) => ({ ...x, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const digits = s.whatsapp_number.replace(/[^0-9]/g, '');
    if (!s.shop_name.trim()) return setError('Shop name is required.');
    if (digits.length < 10) return setError('Enter your WhatsApp number with country code, e.g. 919876543210.');
    const fssai = (s.fssai_number ?? '').trim();
    if (fssai && !/^\d{14}\b/.test(fssai.replace(/\s/g, '')) && !/demo/i.test(fssai)) return setError('An FSSAI licence number has 14 digits.');
    setBusy(true);
    setError(null);
    try { await onSave({ ...s, shop_name: s.shop_name.trim(), whatsapp_number: digits }); } catch (err) { setError(err instanceof Error ? err.message : 'Could not save.'); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="max-w-xl space-y-4">
      <PageHeader title="My store" subtitle="This is what buyers see on your store page." />
      <Card className="p-4">
        <p className="text-xs text-muted-foreground">Your store page</p>
        <a href={storeUrl} target="_blank" rel="noopener noreferrer" className="break-all text-sm font-medium text-secondary underline">{storeUrl}</a>
      </Card>
      <label className="block text-sm font-semibold">Shop name<input className={input} value={s.shop_name} onChange={(e) => set('shop_name', e.target.value)} /></label>
      <label className="block text-sm font-semibold">WhatsApp number (orders come here)<input className={input} inputMode="tel" value={s.whatsapp_number} onChange={(e) => set('whatsapp_number', e.target.value)} placeholder="919876543210" /></label>
      <label className="block text-sm font-semibold">Location<input className={input} value={s.location} onChange={(e) => set('location', e.target.value)} /></label>
      <label className="block text-sm font-semibold">Tagline<input className={input} maxLength={80} value={s.store_tagline} onChange={(e) => set('store_tagline', e.target.value)} placeholder="Hand-embroidered suits from Srinagar" /></label>
      <label className="block text-sm font-semibold">Your story
        <textarea rows={4} className="mt-1.5 w-full rounded-xl border bg-card p-3.5 text-[15px] outline-none focus:border-foreground" value={s.store_bio} onChange={(e) => set('store_bio', e.target.value)} placeholder="Who makes your products, where, and how long you have been doing it." />
      </label>
      <label className="block text-sm font-semibold">FSSAI licence number <span className="font-normal text-muted-foreground">(food sellers only)</span>
        <input className={input} inputMode="numeric" value={s.fssai_number ?? ''} onChange={(e) => set('fssai_number', e.target.value)} placeholder="14-digit number from your FSSAI licence" />
        <span className="mt-1 block text-xs font-normal text-muted-foreground">Required by law to sell saffron, dry fruits or any food. Shown on your food listings.</span>
      </label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Btn type="submit" className="h-12 w-full sm:w-auto sm:px-8" disabled={busy}>{busy ? 'Saving…' : 'Save store details'}</Btn>
    </form>
  );
}
