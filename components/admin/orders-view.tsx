'use client';

import { useMemo, useState } from 'react';
import { PackageSearch } from 'lucide-react';
import type { Account, AdminApi, Order, OrderStatus } from '@/lib/admin-api';
import { Card, Chip, Empty, ORDER, Segmented, inr, timeAgo } from './kit';

const FLOW: OrderStatus[] = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];

export function OrdersView({
  api,
  orders,
  accounts,
  showVendor,
  onChanged,
}: {
  api: AdminApi;
  orders: Order[];
  accounts?: Account[];
  showVendor: boolean;
  onChanged: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [busy, setBusy] = useState<string | null>(null);
  const shop = useMemo(() => new Map((accounts ?? []).map((a) => [a.id, a.shop_name])), [accounts]);
  const list = orders.filter((o) => filter === 'all' || o.status === filter);
  const count = (s: OrderStatus) => orders.filter((o) => o.status === s).length;

  async function move(o: Order, status: OrderStatus) {
    setBusy(o.id);
    try {
      await api.setOrderStatus(o.id, status);
      onChanged(`${o.ref} marked ${ORDER[status].label.toLowerCase()}`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All', count: orders.length },
          ...FLOW.map((s) => ({ value: s, label: ORDER[s].label, count: count(s) })),
        ]}
      />
      {list.length === 0 ? (
        <Empty icon={PackageSearch} title="No orders here" text="Every “Order on WhatsApp” tap is logged here with a reference code, so you can follow it to delivery." />
      ) : (
        <div className="space-y-2.5">
          {list.map((o) => (
            <Card key={o.id} className="p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-bold">
                    {o.ref}
                    <Chip kind="order" value={o.status} />
                    {o.kind === 'enquiry' && <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase">Enquiry</span>}
                  </p>
                  <p className="mt-1 truncate text-sm">{o.product_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.product_code} · Qty {o.quantity}
                    {o.size && ` · Size ${o.size}`}
                    {showVendor && o.vendor_id && ` · ${shop.get(o.vendor_id) ?? 'Seller'}`}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold tabular-nums">{inr(o.unit_price * o.quantity)}</p>
                  <p className="text-xs text-muted-foreground">{timeAgo(o.created_at)}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <label className="sr-only" htmlFor={`st-${o.id}`}>Status for {o.ref}</label>
                <select
                  id={`st-${o.id}`}
                  value={o.status}
                  disabled={busy === o.id}
                  onChange={(e) => void move(o, e.target.value as OrderStatus)}
                  className="h-9 flex-1 rounded-lg border bg-card px-2.5 text-sm sm:flex-none"
                >
                  {FLOW.map((s) => (
                    <option key={s} value={s}>{ORDER[s].label}</option>
                  ))}
                </select>
                {o.status !== 'delivered' && o.status !== 'cancelled' && (
                  <button
                    type="button"
                    disabled={busy === o.id}
                    onClick={() => void move(o, FLOW[FLOW.indexOf(o.status) + 1])}
                    className="press h-9 rounded-lg bg-primary px-3 text-[13px] font-semibold text-primary-foreground disabled:opacity-50"
                  >
                    Mark {ORDER[FLOW[FLOW.indexOf(o.status) + 1]].label.toLowerCase()}
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Buyers share their name, address and payment on WhatsApp with the seller. Only the order reference, product and status are stored here.
      </p>
    </div>
  );
}
