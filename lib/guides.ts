/**
 * Buying guides: evergreen pages that answer what people search before they buy.
 * They earn search traffic and links that product pages alone rarely get.
 * Keep every claim accurate; these pages are about trust.
 */
export interface Guide {
  slug: string;
  title: string;
  description: string;
  updated: string;
  image: string;
  sections: { heading: string; body: string[] }[];
  faqs: { q: string; a: string }[];
  shopLink?: { href: string; label: string };
}

export const guides: Guide[] = [
  {
    slug: 'kashmiri-embroidery-types',
    title: 'Kashmiri embroidery explained: Aari, Sozni, Tilla and Kashida',
    description:
      'How to tell aari, sozni, tilla and kashida embroidery apart, what each one costs in time, and how to choose the right one for everyday wear or a wedding.',
    updated: '2026-12-16',
    image: 'https://images.pexels.com/photos/36552689/pexels-photo-36552689.jpeg?auto=compress&cs=tinysrgb&w=1200',
    sections: [
      {
        heading: 'Why Kashmiri embroidery looks different',
        body: [
          'Kashmiri needlework draws on the valley’s own motifs: the chinar leaf, the almond or paisley (badam), irises, tulips and trailing vines. The same motifs appear across several stitching techniques, so the technique, not the motif, is what tells you how a piece was made.',
        ],
      },
      {
        heading: 'Aari: chain stitch with a hooked needle',
        body: [
          'Aari work is done with a fine hooked needle (the aari) that pulls thread up through the fabric in a continuous chain stitch. It moves faster than hand-needle embroidery, so it can fill larger areas and suits everyday and festive suits alike.',
          'Look for: even chain-like loops on the front and a neat line of stitches on the back.',
        ],
      },
      {
        heading: 'Sozni: fine needlework, slow and precise',
        body: [
          'Sozni (also written sozani) is fine needle embroidery worked with very thin thread, traditionally on shawls and now also on suits and stoles. Dense sozni panels can take weeks or months, which is why genuine hand sozni costs more.',
          'Look for: very fine stitches, soft shading between colours, and slight irregularities that show the work was done by hand.',
        ],
      },
      {
        heading: 'Tilla: metallic thread work',
        body: [
          'Tilla uses gold- or silver-toned metallic thread laid on the fabric and stitched down. It is the classic finish on festive pherans and wedding suits, often around the neckline, cuffs and hem.',
          'Look for: raised, shining outlines; the metallic thread sits on top of the cloth rather than passing through it.',
        ],
      },
      {
        heading: 'Kashida: the wider family',
        body: [
          'Kashida (or kashidakari) is commonly used as the umbrella term for Kashmiri embroidery and its motifs. On a listing it usually means hand embroidery in the Kashmiri style rather than one specific stitch, so ask the seller which stitch is used if it matters to you.',
        ],
      },
      {
        heading: 'Which one should you buy?',
        body: [
          'For daily wear, cotton suits with light aari or thread work are durable and easy to wash. For weddings and Eid, tilla or dense aari on silk or georgette photograph best. For an heirloom piece, choose hand sozni and ask the seller how long it took to make.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is aari embroidery done by hand?',
        a: 'Yes. Aari is worked by hand with a hooked needle. It is faster than needle embroidery, but it is still handwork, not machine embroidery.',
      },
      {
        q: 'Why is sozni embroidery expensive?',
        a: 'Sozni uses very fine thread and small stitches, so a dense panel can take weeks or months of an artisan’s time.',
      },
      {
        q: 'How should I wash a tilla work suit?',
        a: 'Dry clean is safest. Metallic thread can tarnish or loosen in machine washing.',
      },
    ],
    shopLink: { href: '/shop', label: 'Shop embroidered suits' },
  },
  {
    slug: 'how-to-identify-real-pashmina',
    title: 'How to identify real Kashmiri Pashmina',
    description:
      'What makes Pashmina genuine, what the GI tag and testing labels mean, and the common tests that do and do not work.',
    updated: '2026-12-16',
    image: 'https://images.pexels.com/photos/20382095/pexels-photo-20382095.jpeg?auto=compress&cs=tinysrgb&w=1200',
    sections: [
      {
        heading: 'What Pashmina actually is',
        body: [
          'Pashmina is the very fine undercoat fibre of the Changthangi goat of the high Himalayan plateau, spun and woven in Kashmir. The fibre is typically around 12–16 microns thick, much finer than ordinary wool, which is why real Pashmina feels light, warm and soft.',
        ],
      },
      {
        heading: 'Look for the GI label',
        body: [
          'Kashmir Pashmina is a registered Geographical Indication (GI). Genuine pieces can carry a GI label issued after testing by the authorised testing and certification centre in Srinagar. A GI label with a unique number is the strongest proof a buyer can get.',
          'On this marketplace, only listings whose seller has shown a certificate can carry the “GI certified” badge. Everything else is described as Pashmina-blend or fine wool.',
        ],
      },
      {
        heading: 'Tests that help, and tests that don’t',
        body: [
          'Feel and weight: real Pashmina is very light for its warmth and has a slightly matte, not shiny, surface. Shine often means silk or synthetic blends.',
          'The ring test, pulling a shawl through a ring, is not proof: many fine blends pass it, and the test is historically linked to shahtoosh, which is illegal to trade because it comes from an endangered antelope.',
          'Burn tests damage the piece and are unreliable on blends. Trust a certificate over a home test.',
        ],
      },
      {
        heading: 'Price is a signal',
        body: [
          'Hand-spun, hand-woven Pashmina takes many days to make. A “pure Pashmina” shawl at the price of a machine-made wool stole is very unlikely to be pure.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is all Pashmina from Kashmir?',
        a: 'The fibre comes from Changthangi goats of the Ladakh plateau and nearby regions; the traditional spinning and weaving is done in Kashmir. “Kashmir Pashmina” is protected as a Geographical Indication.',
      },
      {
        q: 'What is a Pashmina blend?',
        a: 'A fabric that mixes Pashmina with silk, wool or other fibres. Blends can be beautiful and durable, but they should be sold as blends, not as pure Pashmina.',
      },
    ],
  },
  {
    slug: 'kashmiri-suit-size-guide',
    title: 'Kashmiri suit size guide: how to measure and choose your size',
    description:
      'Measure yourself in two minutes and pick the right size for stitched Kashmiri suits, with typical Indian size measurements and tips for unstitched sets.',
    updated: '2026-12-16',
    image: 'https://images.pexels.com/photos/33824984/pexels-photo-33824984.jpeg?auto=compress&cs=tinysrgb&w=1200',
    sections: [
      {
        heading: 'How to measure',
        body: [
          'Bust: measure around the fullest part of the chest, keeping the tape level. Waist: around the narrowest part. Hip: around the fullest part. Note each in inches.',
          'Compare your bust measurement with the table below. If you are between sizes, choose the larger one; a tailor can take a kurta in, but cannot add fabric.',
        ],
      },
      {
        heading: 'Typical sizes (body bust, inches)',
        body: [
          'S: 34–36 · M: 36–38 · L: 38–40 · XL: 40–42 · XXL: 42–44.',
          'These are typical Indian sizes. Each seller’s cut differs slightly, so always check the measurements on the product page or ask the seller on WhatsApp before ordering.',
        ],
      },
      {
        heading: 'Unstitched suits',
        body: [
          'Unstitched sets come as fabric lengths for the kurta, trousers and dupatta. They are sized for most bodies; check the kurta fabric length in the listing if you want a long kurta or anarkali cut.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I get a custom size?',
        a: 'Many sellers can stitch to measure. Send your measurements on WhatsApp when you order and the seller will confirm before dispatch.',
      },
    ],
    shopLink: { href: '/shop', label: 'Shop suits' },
  },
];

export function getGuide(slug: string) {
  return guides.find((g) => g.slug === slug) ?? null;
}
