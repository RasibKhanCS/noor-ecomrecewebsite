export const colours = [
  { name: 'Olive', value: '#4b4c2c' },
  { name: 'Black', value: '#171713' },
  { name: 'Rose', value: '#a45f5e' },
  { name: 'Taupe', value: '#9a8877' },
  { name: 'Ivory', value: '#e9e1d5' },
];

export const adultSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const kidsSizes = ['2Y', '4Y', '6Y', '8Y', '10Y', '12Y'];

export const categories = [
  {
    name: 'Abayas', image: '/images/abaya-olive.png',
    description: 'Fluid layers, clean lines and quiet detail.',
    subcategories: ['All Abayas', 'Everyday', 'Embroidered', 'Open Front', 'Occasion'],
  },
  {
    name: 'Hijabs', image: '/images/hijab-rose.png',
    description: 'Soft drape and beautiful, breathable texture.',
    subcategories: ['All Hijabs', 'Modal', 'Chiffon', 'Jersey', 'Silk'],
  },
  {
    name: 'Modest Dresses', image: '/images/dress-taupe.png',
    description: 'Considered silhouettes for every invitation.',
    subcategories: ['All Dresses', 'Everyday', 'Pleated', 'Occasion', 'Workwear'],
  },
  {
    name: 'Prayer Wear', image: '/images/prayer-ivory.png',
    description: 'Serene sets created for comfort and coverage.',
    subcategories: ['All Prayer Wear', 'Two Piece', 'One Piece', 'Travel Sets', 'Girls'],
  },
  {
    name: 'Kids Modest Wear', image: '/images/kids-ivory.png',
    description: 'Gentle, joyful pieces made for little moments.',
    subcategories: ['All Kids', 'Dresses', 'Abayas', 'Prayer Sets', 'Occasion'],
  },
];

const base = [
  ['Layla Embroidered Abaya', 'Abayas', 'Embroidered', 18500, '/images/abaya-olive.png', 'Fluid nida with tonal embroidery and an easy, graceful drape.'],
  ['Mariam Open Abaya', 'Abayas', 'Open Front', 16500, '/images/abaya-olive.png', 'A softly tailored open layer for effortless everyday styling.'],
  ['Huda Everyday Abaya', 'Abayas', 'Everyday', 13500, '/images/abaya-olive.png', 'Minimal, fluid and made for beautifully uncomplicated days.'],
  ['Zahra Occasion Abaya', 'Abayas', 'Occasion', 22500, '/images/abaya-olive.png', 'An elegant occasion layer finished with delicate tonal detail.'],
  ['Sana Modal Hijab', 'Hijabs', 'Modal', 3200, '/images/hijab-rose.png', 'Cloud-soft modal with a weightless drape and a matte finish.'],
  ['Mina Chiffon Hijab', 'Hijabs', 'Chiffon', 2900, '/images/hijab-rose.png', 'Airy chiffon that layers beautifully from day to evening.'],
  ['Rania Jersey Hijab', 'Hijabs', 'Jersey', 3400, '/images/hijab-rose.png', 'Stretch jersey designed to stay softly and comfortably in place.'],
  ['Aya Silk Hijab', 'Hijabs', 'Silk', 4900, '/images/hijab-rose.png', 'A softly luminous silk blend for elevated moments.'],
  ['Areeba Pleated Dress', 'Modest Dresses', 'Pleated', 14900, '/images/dress-taupe.png', 'Fine pleats and a fluid skirt create an elegant, easy silhouette.'],
  ['Inaya Day Dress', 'Modest Dresses', 'Everyday', 11900, '/images/dress-taupe.png', 'A softly gathered everyday dress with thoughtful coverage.'],
  ['Maha Evening Dress', 'Modest Dresses', 'Occasion', 19800, '/images/dress-taupe.png', 'Refined drape and delicate finishing for special evenings.'],
  ['Safiya Work Dress', 'Modest Dresses', 'Workwear', 13200, '/images/dress-taupe.png', 'Clean tailoring and soft movement for the modern working day.'],
  ['Noor Prayer Set', 'Prayer Wear', 'Two Piece', 8900, '/images/prayer-ivory.png', 'A breathable two-piece set with full, comfortable coverage.'],
  ['Hana One-Piece Jilbab', 'Prayer Wear', 'One Piece', 7600, '/images/prayer-ivory.png', 'A simple one-piece silhouette designed for peaceful ease.'],
  ['Safa Travel Prayer Set', 'Prayer Wear', 'Travel Sets', 6900, '/images/prayer-ivory.png', 'Lightweight, foldable prayer wear for journeys near and far.'],
  ['Little Noor Prayer Set', 'Prayer Wear', 'Girls', 5200, '/images/prayer-ivory.png', 'A gentle prayer set thoughtfully sized for growing girls.'],
  ['Mira Embroidered Dress', 'Kids Modest Wear', 'Dresses', 7900, '/images/kids-ivory.png', 'A playful flowing dress with delicate botanical embroidery.'],
  ['Lina Little Abaya', 'Kids Modest Wear', 'Abayas', 7200, '/images/kids-ivory.png', 'A comfortable mini abaya with an easy everyday fit.'],
  ['Amani Girls Prayer Set', 'Kids Modest Wear', 'Prayer Sets', 5600, '/images/kids-ivory.png', 'Soft, breathable prayer wear for peaceful little moments.'],
  ['Yara Occasion Dress', 'Kids Modest Wear', 'Occasion', 9400, '/images/kids-ivory.png', 'A special dress with a twirl-ready skirt and tonal detail.'],
];

export const products = base.map(([name, category, subcategory, price, image, description], index) => ({
  id: index + 1,
  name,
  category,
  subcategory,
  price,
  image,
  description,
  sizes: category === 'Kids Modest Wear' ? kidsSizes : adultSizes,
  colours,
  imageClass: `variation-${index % 4}`,
}));

export const formatPrice = (value) => `Rs. ${value.toLocaleString('en-PK')}`;
