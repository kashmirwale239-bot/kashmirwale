import { createLegalPage } from '@/components/legal-page';

const legal = createLegalPage(
  {
    title: 'Privacy Policy',
    description: 'How Kashmiri Suits collects, uses and protects your personal information.',
  },
  {
    title: 'Privacy Policy',
    updated: 'December 2026',
    intro:
      'Your privacy matters to us. This policy explains what information we collect when you browse or order from Kashmiri Suits, and how we handle it.',
    sections: [
      {
        heading: 'Information we collect',
        body: [
          'When you contact us on WhatsApp or by email, we receive the details you share with us: your name, phone number, delivery address, and any measurements or preferences you choose to tell us.',
          'Like most websites, our hosting provider collects basic technical information such as browser type and pages visited. This is used only in aggregate, to understand how the site is used.',
        ],
      },
      {
        heading: 'How we use your information',
        body: [
          'We use your details solely to process your order: confirming availability, arranging delivery, and keeping you updated on WhatsApp. We may also message you about new collections — you can ask us to stop at any time.',
          'We do not sell, rent, or share your personal information with third parties for their own marketing.',
        ],
      },
      {
        heading: 'Storage and security',
        body: [
          'Order details are stored securely with our hosting and database providers, who protect them with industry-standard safeguards. Only our team can access them, and only to serve you.',
        ],
      },
      {
        heading: 'Your choices',
        body: [
          'You may ask us at any time to correct or delete your details, or to stop messaging you. Message us on WhatsApp or write to us and we will take care of it promptly.',
        ],
      },
      {
        heading: 'Contact',
        body: [
          'For any privacy question or request, reach us on WhatsApp or by email. We are happy to help.',
        ],
      },
    ],
  }
);

export const { metadata } = legal;
export default legal.Page;
