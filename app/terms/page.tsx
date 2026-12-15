import { createLegalPage } from '@/components/legal-page';

const legal = createLegalPage(
  {
    title: 'Terms & Conditions',
    description: 'The terms that apply when you browse or order from Kashmiri Suits.',
  },
  {
    title: 'Terms & Conditions',
    updated: 'December 2026',
    intro:
      'These terms apply when you browse this website or place an order with Kashmiri Suits through WhatsApp or email.',
    sections: [
      {
        heading: 'Using this site',
        body: [
          'The content on this site — photographs, descriptions, and design — belongs to Kashmiri Suits and may not be copied or reused commercially without our written permission.',
          'Prices and availability shown on the site are indicative. Your order is final only after we confirm it personally on WhatsApp.',
        ],
      },
      {
        heading: 'Orders',
        body: [
          'Placing an order on WhatsApp is an expression of interest, not an automatic contract. An order is confirmed only when we reply confirming availability, price, and delivery details.',
          'We may decline or cancel an order (with a full refund, if payment was made) if a piece becomes unavailable, if an address is outside our delivery range, or in case of a pricing error.',
        ],
      },
      {
        heading: 'Prices and payment',
        body: [
          'All prices are listed in Indian Rupees and include applicable taxes. Payment is arranged personally on WhatsApp after confirmation — we never ask for card details in chat.',
        ],
      },
      {
        heading: 'Product information',
        body: [
          'We photograph every piece carefully and describe fabric and work honestly. Slight variation in colour may occur between screens, and in handmade embroidery no two pieces are perfectly identical — this is the nature of the craft, not a defect.',
        ],
      },
      {
        heading: 'Liability',
        body: [
          'Our liability for any order is limited to the amount you paid for it. Nothing in these terms affects your statutory consumer rights.',
        ],
      },
    ],
  }
);

export const { metadata } = legal;
export default legal.Page;
