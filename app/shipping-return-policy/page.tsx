import { createLegalPage } from '@/components/legal-page';

const legal = createLegalPage(
  {
    title: 'Shipping & Return Policy',
    description: 'Shipping times, charges, and the exchange and return policy of Kashmiri Suits.',
  },
  {
    title: 'Shipping & Return Policy',
    updated: 'December 2026',
    intro:
      'Everything you need to know about how your order travels to you, and what happens if it is not quite right.',
    sections: [
      {
        heading: 'Shipping within India',
        body: [
          'We ship across India through trusted courier partners. Orders typically arrive within 3–7 working days after confirmation, and you receive tracking details on WhatsApp as soon as they dispatch.',
          'Shipping is free within India on orders above ₹5,000; a flat fee may apply below that, which we confirm with you before dispatch.',
        ],
      },
      {
        heading: 'International shipping',
        body: [
          'We ship worldwide on request. Message us on WhatsApp with your location and the pieces you love, and we will quote the shipping cost and time honestly before you commit.',
        ],
      },
      {
        heading: 'Returns and exchanges',
        body: [
          'If a suit does not fit, or is not as described, message us on WhatsApp within 7 days of delivery and we will arrange an exchange or refund.',
          'Suits must be unworn and unwashed, with tags intact. Custom or altered pieces cannot be returned unless there is a defect.',
          'Refunds are issued to the original payment method within 5–7 working days of the returned piece reaching us.',
        ],
      },
      {
        heading: 'Damaged or wrong item',
        body: [
          'If your parcel arrives damaged, or you receive a different piece than ordered, message us with a photo within 48 hours and we will make it right — with a replacement or a full refund, whichever you prefer.',
        ],
      },
      {
        heading: 'Cancellations',
        body: [
          'You may cancel an order any time before it is dispatched by messaging us on WhatsApp. Once dispatched, the return process above applies.',
        ],
      },
    ],
  }
);

export const { metadata } = legal;
export default legal.Page;
