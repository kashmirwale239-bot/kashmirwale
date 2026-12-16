'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck, Boxes, Check, ClipboardCheck, FolderTree, LayoutDashboard, MessageCircle, Pencil, Plus,
  Power, PowerOff, Search, ShoppingBag, Store, Trash2, Users, X,
} from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { type Account, type AdminApi, type Order, type VendorStatus, listingStatus } from '@/lib/admin-api';
import { departmentOf } from '@/lib/departments';
import { qualityChecks, qualityScore } from '@/lib/listing-quality';
import type { Category, Product } from '@/lib/types';
import { showSnackbar } from '@/components/store/snackbar';
import { CategoryEditor } from './category-editor';
import { AdminShell, type NavItem } from './shell';
import { Btn, Card, Chip, DailyBars, Empty, ErrorBanner, ListSkeleton, PageHeader, Segmented, StatCard, Thumb, inr, timeAgo } from './kit';
import { OrdersView } from './orders-view';
import { ProtectOrdersView } from './protect-orders';
import { payoutDue, type ProtectOrder } from '@/lib/protect';
import { Checklist, ProductEditor } from './product-editor';

type Tab = 'home' | 'review' | 'products' | 'sellers' | 'orders' | 'categories';

const FOOD_REASONS = [
  'Seller FSSAI licence missing',
  'Show the label with packing and best-before dates',
  'Photo is blurry or too dark',
  'Title does not match the product',
  'Pack sizes or prices look wrong',
  'Saffron grade / GI claim needs proof',
  'Wrong category',
];

const REASONS = [
  'Photo is blurry or too dark',
  'Add back view and embroidery close-up',
  'Title does not match the product',
  'Wrong category',
  'Price looks incorrect',
  'Photo has watermark, text or phone number',
  'GI / Pashmina claim needs a certificate',
];

export function OwnerPanel({ api, me, onSignOut, banner }: { api: AdminApi; me: Account; onSignOut: () => void; banner?: React.ReactNode }) {
  const [tab, setTab] = useState<Tab>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [protect, setProtect] = useState<ProtectOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ product: Product | null } | null>(null);
  const [reviewing, setReviewing] = useState<Product | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, c, a, o, k] = await Promise.all([api.listProducts(), api.listCategories(), api.listAccounts(), api.listOrders(), api.listProtectOrders()]);
      setProtect(k);
      setProducts(p);
      setCategories(c);
      setAccounts(a);
      setOrders(o);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the dashboard.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const done = (msg: string) => {
    showSnackbar(msg);
    void load();
  };

  const vendors = accounts.filter((a) => a.role === 'vendor');
  const queue = products.filter((p) => listingStatus(p) === 'review');
  const pendingVendors = vendors.filter((v) => v.status === 'pending');
  const ownerTodo = protect.filter((o) => o.status === 'return_requested' || payoutDue(o) || (o.status === 'cancelled' && o.payment_status === 'held')).length;
  const shop = useMemo(() => new Map(accounts.map((a) => [a.id, a.shop_name])), [accounts]);

  const nav: NavItem<Tab>[] = [
    { id: 'home', label: 'Home', icon: LayoutDashboard },
    { id: 'review', label: 'Review', icon: ClipboardCheck, badge: queue.length },
    { id: 'products', label: 'Products', icon: Boxes },
    { id: 'sellers', label: 'Sellers', icon: Users, badge: pendingVendors.length },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: ownerTodo },
    { id: 'categories', label: 'Categories', icon: FolderTree, desktopOnly: true },
  ];

  return (
    <AdminShell role="Owner" name={me.shop_name || me.email} nav={nav} active={tab} onNavigate={setTab} onSignOut={onSignOut} banner={banner}>
      {error && <div className="mb-4"><ErrorBanner message={error} onRetry={() => void load()} /></div>}

      {tab === 'home' && (
        <Home
          loading={loading}
          products={products}
          orders={orders}
          queue={queue}
          pendingVendors={pendingVendors}
          shop={shop}
          go={setTab}
          onReview={setReviewing}
        />
      )}

      {tab === 'review' && (
        <div className="space-y-4">
          <PageHeader title="Review queue" subtitle="Approve listings before they go live. Oldest first." />
          {loading ? <ListSkeleton /> : queue.length === 0 ? (
            <Empty icon={ClipboardCheck} title="All caught up" text="New and edited listings from sellers appear here for review." />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {[...queue].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((p) => (
                <ReviewCard key={p.id} p={p} dept={departmentOf(categories, p.category)} shop={shop.get(p.vendor_id ?? '') ?? 'Platform'} onOpen={() => setReviewing(p)} onApprove={async () => { await api.review(p.id, 'approve'); done(`“${p.name}” is live`); }} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'products' && (
        <ProductsTab
          loading={loading}
          products={products}
          shop={shop}
          off={new Set(vendors.filter((v) => v.status === 'suspended').map((v) => v.id))}
          onAdd={() => setEditing({ product: null })}
          onEdit={(p) => setEditing({ product: p })}
          onReview={setReviewing}
          onToggle={async (p, live) => { await api.review(p.id, live ? 'approve' : 'unlist'); done(live ? `“${p.name}” is live` : `“${p.name}” hidden from store`); }}
          onDelete={async (p) => { if (!confirm(`Delete “${p.name}” permanently? This cannot be undone.`)) return; await api.removeProduct(p.id); done('Product deleted'); }}
          onCategories={() => setTab('categories')}
        />
      )}

      {tab === 'sellers' && <SellersTab loading={loading} api={api} vendors={vendors} products={products} orders={orders} onChanged={done} />}

      {tab === 'orders' && (
        <div className="space-y-4">
          <PageHeader title="Orders" subtitle="KashmirWale Protect orders across all sellers: returns, refunds and seller payouts." />
          {loading ? <ListSkeleton /> : (
            <>
              <ProtectOrdersView api={api} orders={protect} role="owner" onChanged={done} sellerWhatsapp={new Map(accounts.map((a) => [a.id, a.whatsapp_number]))} />
          <details className="rounded-2xl border bg-card p-3.5">
            <summary className="cursor-pointer text-sm font-semibold">WhatsApp enquiries ({orders.length})<span className="ml-2 text-xs font-normal text-muted-foreground">Logged taps on “Order on WhatsApp”, not covered by Protect</span></summary>
            <div className="mt-3">
                  <OrdersView api={api} orders={orders} accounts={accounts} showVendor onChanged={done} />
                </div>
              </details>
            </>
          )}
        </div>
      )}

      {tab === 'categories' && <CategoryEditor api={api} categories={categories} products={products} onChanged={done} />}

      {editing && (
        <ProductEditor
          api={api}
          product={editing.product}
          categories={categories}
          isOwner
          onClose={() => setEditing(null)}
          onSaved={(m) => { setEditing(null); done(m); }}
        />
      )}

      <ReviewSheet
        product={reviewing}
        dept={reviewing ? departmentOf(categories, reviewing.category) : 'clothing'}
        shop={reviewing ? shop.get(reviewing.vendor_id ?? '') ?? 'Platform' : ''}
        onClose={() => setReviewing(null)}
        onDecide={async (decision, note) => {
          const p = reviewing!;
          await api.review(p.id, decision, note);
          setReviewing(null);
          done(decision === 'approve' ? `“${p.name}” is live` : 'Sent back to the seller with your note');
        }}
      />
    </AdminShell>
  );
}

function checksFor(p: Product, dept: string) {
  return qualityChecks({
    name: p.name, description: p.description, images: p.images?.length ? p.images : [p.image].filter(Boolean),
    price: p.price, fabric: p.fabric, work: p.work, sizes: p.sizes, category: p.category,
    department: dept, variants: p.variants, attributes: p.attributes,
  });
}

// ---------------------------------------------------------------- Home

function Home({
  loading, products, orders, queue, pendingVendors, shop, go, onReview,
}: {
  loading: boolean; products: Product[]; orders: Order[]; queue: Product[]; pendingVendors: Account[];
  shop: Map<string, string>; go: (t: Tab) => void; onReview: (p: Product) => void;
}) {
  const weekAgo = Date.now() - 7 * 86_400_000;
  const week = orders.filter((o) => new Date(o.created_at).getTime() >= weekAgo && o.status !== 'cancelled');
  const weekValue = week.filter((o) => o.kind === 'order').reduce((s, o) => s + o.unit_price * o.quantity, 0);
  const live = products.filter((p) => p.is_listed).length;
  const hour = new Date().getHours();

  if (loading) return <ListSkeleton rows={6} />;
  return (
    <div className="space-y-5">
      <PageHeader title={hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'} subtitle="Here is your marketplace today." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Orders, last 7 days" value={week.length} hint={`${inr(weekValue)} order value`} onClick={() => go('orders')} />
        <StatCard label="Live products" value={live} hint={`${products.length} total`} onClick={() => go('products')} />
        <StatCard label="Waiting for review" value={queue.length} tone={queue.length ? 'warn' : 'default'} hint={queue.length ? 'Tap to review' : 'All clear'} onClick={() => go('review')} />
        <StatCard label="Sellers to approve" value={pendingVendors.length} tone={pendingVendors.length ? 'warn' : 'default'} hint={pendingVendors.length ? 'Tap to approve' : 'All clear'} onClick={() => go('sellers')} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-4">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold">Orders per day</p>
            <p className="text-xs text-muted-foreground">Last 14 days</p>
          </div>
          <div className="mt-3">
            <DailyBars dates={orders.map((o) => o.created_at)} label="Orders per day, last 14 days" />
          </div>
        </Card>

        <Card className="p-4">
          <p className="font-semibold">Needs your attention</p>
          <ul className="mt-2 divide-y">
            {pendingVendors.slice(0, 3).map((v) => (
              <li key={v.id}>
                <button type="button" onClick={() => go('sellers')} className="flex w-full items-center gap-3 py-2.5 text-left">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-800">{v.shop_name.charAt(0)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{v.shop_name}</span>
                    <span className="text-xs text-muted-foreground">New seller · {v.created_at ? timeAgo(v.created_at) : ''}</span>
                  </span>
                  <Chip kind="vendor" value="pending" />
                </button>
              </li>
            ))}
            {queue.slice(0, 4).map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onReview(p)} className="flex w-full items-center gap-3 py-2.5 text-left">
                  <Thumb src={p.image} className="h-11 w-9" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span className="text-xs text-muted-foreground">{shop.get(p.vendor_id ?? '') ?? 'Platform'} · {timeAgo(p.created_at)}</span>
                  </span>
                  <Chip kind="listing" value="review" />
                </button>
              </li>
            ))}
            {!pendingVendors.length && !queue.length && <li className="py-6 text-center text-sm text-muted-foreground">Nothing waiting. 🎉</li>}
          </ul>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-baseline justify-between">
          <p className="font-semibold">Latest orders</p>
          <button type="button" onClick={() => go('orders')} className="text-sm font-medium text-secondary">See all</button>
        </div>
        <ul className="mt-2 divide-y">
          {orders.slice(0, 5).map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{o.product_name}</span>
                <span className="text-xs text-muted-foreground">{o.ref} · {shop.get(o.vendor_id ?? '') ?? 'Platform'} · {timeAgo(o.created_at)}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="text-sm font-semibold tabular-nums">{inr(o.unit_price * o.quantity)}</span>
                <Chip kind="order" value={o.status} />
              </span>
            </li>
          ))}
          {!orders.length && <li className="py-6 text-center text-sm text-muted-foreground">No orders yet.</li>}
        </ul>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Review

function ReviewCard({ p, shop, dept, onOpen, onApprove }: { p: Product; shop: string; dept: string; onOpen: () => void; onApprove: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const score = qualityScore(checksFor(p, dept));
  return (
    <Card className="flex gap-3 p-3">
      <button type="button" onClick={onOpen} aria-label={`Open ${p.name}`}>
        <Thumb src={p.image} className="h-28 w-[84px]" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col">
        <button type="button" onClick={onOpen} className="text-left">
          <p className="line-clamp-2 text-sm font-semibold">{p.name}</p>
        </button>
        <p className="mt-0.5 text-xs text-muted-foreground">{shop} · {timeAgo(p.created_at)}</p>
        <p className="mt-1 flex items-center gap-2 text-sm">
          <span className="font-bold">{inr(p.price)}</span>
          <span className={cn('rounded-md px-1.5 py-0.5 text-[11px] font-bold', score >= 80 ? 'bg-success/10 text-success' : score >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-destructive/10 text-destructive')}>
            Quality {score}%
          </span>
        </p>
        <div className="mt-auto flex gap-2 pt-2">
          <Btn size="sm" variant="good" disabled={busy} onClick={async () => { setBusy(true); try { await onApprove(); } finally { setBusy(false); } }}>
            <Check className="h-4 w-4" aria-hidden /> Approve
          </Btn>
          <Btn size="sm" variant="outline" onClick={onOpen}>Review</Btn>
        </div>
      </div>
    </Card>
  );
}

function ReviewSheet({
  product, shop, dept, onClose, onDecide,
}: {
  product: Product | null; shop: string; dept: string; onClose: () => void;
  onDecide: (d: 'approve' | 'changes', note?: string) => Promise<void>;
}) {
  const [reasons, setReasons] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setReasons([]); setNote(''); }, [product?.id]);
  if (!product) return null;
  const images = product.images?.length ? product.images : [product.image].filter(Boolean);
  const checks = checksFor(product, dept);
  const isFood = dept === 'food';
  const rows: [string, string][] = isFood
    ? [
        ['Category', product.category],
        ['Packs', (product.variants ?? []).map((v) => `${v.label} ₹${v.price}`).join(' · ')],
        ...Object.entries(product.attributes ?? {}),
        ['Stock', product.available ? 'In stock' : 'Sold out'],
      ]
    : [['Category', product.category], ['Fabric', product.fabric], ['Work', product.work], ['Set', product.pieces], ['Sizes', product.sizes], ['Stock', product.available ? 'In stock' : 'Sold out']];
  const message = [...reasons, note.trim()].filter(Boolean).join('. ');

  const decide = async (d: 'approve' | 'changes') => {
    setBusy(true);
    try { await onDecide(d, message); } finally { setBusy(false); }
  };

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <SheetTitle className="text-base">Review listing</SheetTitle>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {images.map((src) => <Thumb key={src} src={src} className="h-56 w-[168px]" />)}
          </div>
          <div>
            <div className="flex items-start justify-between gap-2">
              <p className="text-lg font-bold leading-snug">{product.name}</p>
              <Chip kind="listing" value={listingStatus(product)} />
            </div>
            <p className="text-sm text-muted-foreground">{shop} · {product.code}</p>
            <p className="mt-1 text-lg font-bold">{inr(product.price)}{product.mrp ? <span className="ml-2 text-sm font-normal text-muted-foreground line-through">{inr(product.mrp)}</span> : null}</p>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v || '—'}</dd></div>
            ))}
          </dl>
          <p className="text-sm leading-relaxed text-foreground/85">{product.description || <em className="text-muted-foreground">No description</em>}</p>
          <Checklist checks={checks} score={qualityScore(checks)} />
          <div>
            <p className="text-sm font-semibold">If it needs changes, tell the seller why</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(isFood ? FOOD_REASONS : REASONS).map((r) => (
                <button key={r} type="button" onClick={() => setReasons((rs) => rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r])} className={cn('press rounded-full border px-3 py-1.5 text-[13px]', reasons.includes(r) ? 'border-destructive bg-destructive/5 text-destructive' : 'bg-card')}>
                  {r}
                </button>
              ))}
            </div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Add a note (optional)" className="mt-2 w-full rounded-xl border bg-card p-3 text-sm outline-none focus:border-foreground" />
          </div>
        </div>
        <div className="pb-safe flex gap-2 border-t p-3">
          <Btn variant="danger" className="h-12 flex-1" disabled={busy || !message} onClick={() => void decide('changes')}>
            <X className="h-4 w-4" aria-hidden /> Request changes
          </Btn>
          <Btn variant="good" className="h-12 flex-1" disabled={busy} onClick={() => void decide('approve')}>
            <Check className="h-4 w-4" aria-hidden /> Approve & publish
          </Btn>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ---------------------------------------------------------------- Products

function ProductsTab({
  loading, products, shop, off, onAdd, onEdit, onReview, onToggle, onDelete, onCategories,
}: {
  loading: boolean; products: Product[]; shop: Map<string, string>; off: Set<string>;
  onAdd: () => void; onEdit: (p: Product) => void; onReview: (p: Product) => void;
  onToggle: (p: Product, live: boolean) => Promise<void>; onDelete: (p: Product) => Promise<void>; onCategories: () => void;
}) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'live' | 'review' | 'changes' | 'out'>('all');
  const match = (p: Product) =>
    (filter === 'all' || (filter === 'out' ? !p.available : listingStatus(p) === filter)) &&
    (!q || `${p.name} ${p.code} ${shop.get(p.vendor_id ?? '') ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const list = products.filter(match);
  const n = (f: typeof filter) => products.filter((p) => (f === 'out' ? !p.available : f === 'all' || listingStatus(p) === f)).length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Products"
        subtitle={`${products.length} across all sellers`}
        action={
          <div className="flex gap-2">
            <Btn variant="outline" size="sm" onClick={onCategories} className="hidden sm:inline-flex lg:hidden"><FolderTree className="h-4 w-4" aria-hidden /> Categories</Btn>
            <Btn size="sm" onClick={onAdd}><Plus className="h-4 w-4" aria-hidden /> Add</Btn>
          </div>
        }
      />
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, code or seller" className="h-11 w-full rounded-xl border bg-card pl-10 pr-3 text-[15px] outline-none focus:border-foreground" aria-label="Search products" />
      </div>
      <Segmented value={filter} onChange={setFilter} options={[
        { value: 'all', label: 'All', count: n('all') },
        { value: 'live', label: 'Live', count: n('live') },
        { value: 'review', label: 'In review', count: n('review') },
        { value: 'changes', label: 'Changes requested', count: n('changes') },
        { value: 'out', label: 'Sold out', count: n('out') },
      ]} />
      <button type="button" onClick={onCategories} className="text-sm font-medium text-secondary sm:hidden">Manage categories →</button>
      {loading ? <ListSkeleton /> : list.length === 0 ? (
        <Empty icon={Boxes} title="No products match" text="Try a different search or filter." />
      ) : (
        <div className="space-y-2">
          {list.map((p) => {
            const status = listingStatus(p);
            return (
              <Card key={p.id} className="flex items-center gap-3 p-2.5 sm:p-3">
                <Thumb src={p.image} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{p.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{p.code} · {shop.get(p.vendor_id ?? '') ?? 'Platform'}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-sm font-bold tabular-nums">{inr(p.price)}</span>
                    <Chip kind="listing" value={status} />
                    {!p.available && <span className="text-[11px] font-semibold text-muted-foreground">Sold out</span>}
                    {p.vendor_id && off.has(p.vendor_id) && <span className="text-[11px] font-semibold text-destructive">Seller disabled · hidden</span>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  {status !== 'live' ? (
                    <Btn size="sm" variant="outline" onClick={() => onReview(p)}>Review</Btn>
                  ) : (
                    <Btn size="sm" variant="ghost" onClick={() => void onToggle(p, false)} className="hidden sm:inline-flex">Hide</Btn>
                  )}
                  <button type="button" onClick={() => onEdit(p)} className="rounded-full p-2 hover:bg-muted" aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" aria-hidden /></button>
                  <button type="button" onClick={() => void onDelete(p)} className="hidden rounded-full p-2 text-destructive hover:bg-destructive/5 sm:block" aria-label={`Delete ${p.name}`}><Trash2 className="h-4 w-4" aria-hidden /></button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Sellers

function SellersTab({ loading, api, vendors, products, orders, onChanged }: {
  loading: boolean; api: AdminApi; vendors: Account[]; products: Product[]; orders: Order[]; onChanged: (m: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | VendorStatus>(vendors.some((v) => v.status === 'pending') ? 'pending' : 'all');
  const [busy, setBusy] = useState<string | null>(null);
  const list = vendors.filter((v) => filter === 'all' || v.status === filter);
  const n = (s: 'all' | VendorStatus) => vendors.filter((v) => s === 'all' || v.status === s).length;

  async function act(v: Account, fn: () => Promise<void>, msg: string) {
    setBusy(v.id);
    try { await fn(); onChanged(msg); } catch (e) { showSnackbar(e instanceof Error ? e.message : 'Failed'); } finally { setBusy(null); }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Sellers" subtitle="Approve sellers before they can list products." />
      <Segmented value={filter} onChange={setFilter} options={[
        { value: 'pending', label: 'Waiting', count: n('pending') },
        { value: 'approved', label: 'Approved', count: n('approved') },
        { value: 'suspended', label: 'Disabled', count: n('suspended') },
        { value: 'rejected', label: 'Rejected', count: n('rejected') },
        { value: 'all', label: 'All', count: n('all') },
      ]} />
      {loading ? <ListSkeleton /> : list.length === 0 ? (
        <Empty icon={Store} title="No sellers here" text="Sellers sign up from the “Sell with us” link. They appear here for approval." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((v) => {
            const live = products.filter((p) => p.vendor_id === v.id && p.is_listed).length;
            const disabled = v.status === 'suspended';
            const ordersCount = orders.filter((o) => o.vendor_id === v.id).length;
            return (
              <Card key={v.id} className="p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">{v.shop_name.charAt(0)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <span className="truncate">{v.shop_name}</span>
                      {v.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-accent" aria-label="Verified" />}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{v.email}</p>
                    <p className="text-xs text-muted-foreground">{v.location ?? 'Kashmir'}{v.created_at && ` · joined ${timeAgo(v.created_at)}`}</p>
                  </div>
                  <Chip kind="vendor" value={v.status} />
                </div>
                {disabled && (
                  <p className="mt-3 rounded-lg bg-destructive/5 px-3 py-2 text-xs text-destructive">
                    Disabled: all {live} of this seller&apos;s products are hidden from the store, search and order links. Nothing is deleted.
                  </p>
                )}
                {(v.status === 'approved' || disabled) && (
                  <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl bg-muted py-2"><p className="text-lg font-bold">{live}</p><p className="text-[11px] text-muted-foreground">{disabled ? 'Products hidden' : 'Live products'}</p></div>
                    <div className="rounded-xl bg-muted py-2"><p className="text-lg font-bold">{ordersCount}</p><p className="text-[11px] text-muted-foreground">Orders</p></div>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {(v.status === 'pending' || v.status === 'rejected') && (
                    <Btn size="sm" variant="good" disabled={busy === v.id} onClick={() => void act(v, () => api.setVendorStatus(v.id, 'approved'), `${v.shop_name} approved`)}>
                      <Check className="h-4 w-4" aria-hidden /> Approve
                    </Btn>
                  )}
                  {disabled && (
                    <Btn size="sm" variant="good" disabled={busy === v.id} onClick={() => void act(v, () => api.setVendorStatus(v.id, 'approved'), `${v.shop_name} enabled. ${live} products are back in the store`)}>
                      <Power className="h-4 w-4" aria-hidden /> Enable seller
                    </Btn>
                  )}
                  {v.status === 'pending' && (
                    <Btn size="sm" variant="danger" disabled={busy === v.id} onClick={() => void act(v, () => api.setVendorStatus(v.id, 'rejected'), `${v.shop_name} rejected`)}>Reject</Btn>
                  )}
                  {v.status === 'approved' && (
                    <Btn size="sm" variant="outline" disabled={busy === v.id} onClick={() => void act(v, () => api.setVendorVerified(v.id, !v.verified), v.verified ? 'Verified badge removed' : `${v.shop_name} verified`)}>
                      <BadgeCheck className="h-4 w-4" aria-hidden /> {v.verified ? 'Remove badge' : 'Mark verified'}
                    </Btn>
                  )}
                  {v.status === 'approved' && (
                    <Btn size="sm" variant="danger" disabled={busy === v.id} onClick={() => { if (confirm(`Disable ${v.shop_name}?\n\nAll ${live} of their products disappear from the store, search and order links right away. They cannot add or edit products. Nothing is deleted: enable them again to bring everything back.`)) void act(v, () => api.setVendorStatus(v.id, 'suspended'), `${v.shop_name} disabled. ${live} products hidden`); }}>
                      <PowerOff className="h-4 w-4" aria-hidden /> Disable seller
                    </Btn>
                  )}
                  {v.whatsapp_number && (
                    <a href={`https://wa.me/${v.whatsapp_number}`} target="_blank" rel="noopener noreferrer" className="press inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-whatsapp hover:bg-muted">
                      <MessageCircle className="h-4 w-4" aria-hidden /> Message
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
