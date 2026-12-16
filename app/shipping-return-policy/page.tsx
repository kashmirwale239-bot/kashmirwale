import { createLegalPage } from '@/components/legal-page';
import { PROTECT } from '@/lib/protect';
import { siteConfig } from '@/lib/site-config';
import { formatPrice } from '@/lib/whatsapp';

const legal = createLegalPage(
  {
    title: 'Shipping & Return Policy',
    description: `Delivery charges and times, cash on delivery, and the ${PROTECT.returnDays}-day return policy for every order on ${siteConfig.name}, backed by ${PROTECT.name}.`,
    alternates: { canonical: '/shipping-return-policy' },
  },
  {
    title: 'Shipping & Return Policy',
    updated: 'December 2026',
    intro: `Every order placed through checkout on ${siteConfig.name} is covered by ${PROTECT.name}: pay on delivery after you see the parcel, or pay online and Kashmirwale holds your money until your return window closes. The same rules apply to every seller. The short version is on the ${PROTECT.name} page (/protect).`,
    sections: [
      {
        heading: 'Shipping within India',
        body: [
          `Sellers dispatch within ${siteConfig.delivery.dispatchDays} working days, and most orders arrive in ${siteConfig.delivery.india}. Your order page shows the courier and tracking number as soon as the parcel leaves.`,
          `Delivery is free on orders from ${formatPrice(PROTECT.freeDeliveryFrom)} per seller. Below that, delivery costs ${formatPrice(PROTECT.deliveryFee)}, shown before you pay.`,
          `Cash on delivery is available in India for orders up to ${formatPrice(PROTECT.codLimit)} per seller. You pay the seller's courier in cash or by UPI. If a cash-on-delivery order is returned, the seller refunds you by UPI or bank transfer. If the seller has not refunded you within ${PROTECT.refundBusinessDays} business days of the return reaching them, Kashmirwale refunds you itself.`,
        ],
      },
      {
        heading: 'International shipping',
        body: [
          'We ship worldwide on request. Message us with your country and the pieces you want, and we will give you a fixed shipping price and delivery date before you order. International orders are covered by Protect in the same way.',
        ],
      },
      {
        heading: 'Returns',
        body: [
          `Ask for a return from your order page within ${PROTECT.returnDays} days of delivery if the size is wrong, it does not look like the photos, or it is not what you ordered.`,
          'Clothing must be unworn and unwashed, with tags. Pieces stitched or altered for you can be returned only if they are faulty or not as described.',
          `If a piece sold as hand-embroidered turns out to be machine work, report it within ${PROTECT.authenticityDays} days of delivery for a full refund, including delivery.`,
        ],
      },
      {
        heading: 'Damaged, wrong or spoiled items',
        body: [
          `Report a damaged parcel, a wrong item or spoiled food within ${PROTECT.damageHours} hours of delivery, with a photo, and choose a replacement or a full refund.`,
          'Food cannot be returned once opened, unless it is spoiled, damaged or not as described.',
        ],
      },
      {
        heading: 'Refunds',
        body: [
          `Refunds go back to the way you paid within ${PROTECT.refundBusinessDays} business days of the return reaching the seller. Cash-on-delivery orders are refunded by UPI or bank transfer.`,
        ],
      },
      {
        heading: 'Cancellations',
        body: [
          'You can cancel any time before your order is shipped: message us with your order number and we refund you in full. Once shipped, the return process above applies.',
        ],
      },
      {
        heading: 'Orders arranged on WhatsApp',
        body: [
          `${PROTECT.name} covers orders placed and paid through checkout on this website. If a seller asks you to pay them directly, do not pay and tell us.`,
        ],
      },
    ],
  }
);

export const { metadata } = legal;
export default legal.Page;
