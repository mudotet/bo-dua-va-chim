import type { ClothingItem } from '../types'

const ALL_WEATHER = ['sunny', 'hot', 'rainy', 'cold'] as const

export const DEMO_CLOSET: ClothingItem[] = [
  // Tops
  { id: 'd-tee-white', name: 'Cloud white tee', category: 'top', kind: 'tee', color: '#F7F5F2', weather: ['sunny', 'hot', 'rainy'], occasions: ['casual', 'school', 'sporty'] },
  { id: 'd-tee-pink', name: 'Bubblegum baby tee', category: 'top', kind: 'tee', color: '#FF9EC7', weather: ['sunny', 'hot'], occasions: ['casual', 'date', 'party'] },
  { id: 'd-tank-mint', name: 'Mint ribbed tank', category: 'top', kind: 'tank', color: '#9FE8C9', weather: ['hot', 'sunny'], occasions: ['casual', 'sporty', 'party'] },
  { id: 'd-tank-black', name: 'Little black tank', category: 'top', kind: 'tank', color: '#2E2A33', weather: ['hot', 'sunny'], occasions: ['party', 'date', 'casual'] },
  { id: 'd-sweater-lilac', name: 'Lilac fuzzy sweater', category: 'top', kind: 'sweater', color: '#BDA6F2', weather: ['cold', 'rainy'], occasions: ['casual', 'school', 'date'] },
  { id: 'd-sweater-cream', name: 'Oatmeal knit', category: 'top', kind: 'sweater', color: '#EFE2C8', weather: ['cold', 'rainy'], occasions: ['casual', 'school'] },
  { id: 'd-hoodie-gray', name: 'Heather gray hoodie', category: 'top', kind: 'hoodie', color: '#A9A6AE', weather: ['cold', 'rainy', 'sunny'], occasions: ['casual', 'sporty', 'school'] },
  { id: 'd-hoodie-sky', name: 'Sky blue hoodie', category: 'top', kind: 'hoodie', color: '#8EC5F2', weather: ['cold', 'rainy'], occasions: ['casual', 'sporty'] },
  { id: 'd-blouse-butter', name: 'Butter puff blouse', category: 'top', kind: 'blouse', color: '#FFE98A', weather: ['sunny', 'hot'], occasions: ['date', 'school', 'party'] },
  { id: 'd-blouse-white', name: 'Lace collar blouse', category: 'top', kind: 'blouse', color: '#FFFFFF', weather: ['sunny', 'rainy', 'cold'], occasions: ['school', 'date'] },

  // Bottoms
  { id: 'd-jeans-light', name: 'Light wash jeans', category: 'bottom', kind: 'jeans', color: '#9DB8DA', weather: [...ALL_WEATHER], occasions: ['casual', 'school', 'date'] },
  { id: 'd-jeans-dark', name: 'Dark indigo jeans', category: 'bottom', kind: 'jeans', color: '#3A4A78', weather: ['cold', 'rainy', 'sunny'], occasions: ['casual', 'school', 'party'] },
  { id: 'd-shorts-denim', name: 'Denim cut-offs', category: 'bottom', kind: 'shorts', color: '#7FA3CF', weather: ['hot', 'sunny'], occasions: ['casual', 'sporty'] },
  { id: 'd-shorts-bike', name: 'Black bike shorts', category: 'bottom', kind: 'shorts', color: '#2B2830', weather: ['hot', 'sunny'], occasions: ['sporty', 'casual'] },
  { id: 'd-skirt-plaid', name: 'Pink pleated skirt', category: 'bottom', kind: 'skirt', color: '#F58DB4', weather: ['sunny', 'hot'], occasions: ['date', 'party', 'school'] },
  { id: 'd-skirt-black', name: 'Black mini skirt', category: 'bottom', kind: 'skirt', color: '#26232B', weather: ['sunny', 'hot', 'rainy'], occasions: ['party', 'date'] },
  { id: 'd-cargo-khaki', name: 'Khaki cargos', category: 'bottom', kind: 'cargo', color: '#C9B78F', weather: ['sunny', 'rainy', 'cold'], occasions: ['casual', 'sporty'] },

  // Outerwear
  { id: 'd-jacket-denim', name: 'Oversized denim jacket', category: 'outer', kind: 'jacket', color: '#6F93C4', weather: ['sunny', 'rainy', 'cold'], occasions: ['casual', 'school', 'party'] },
  { id: 'd-jacket-yellow', name: 'Raincoat yellow jacket', category: 'outer', kind: 'jacket', color: '#FFD84D', weather: ['rainy'], occasions: ['casual', 'school'] },
  { id: 'd-cardigan-pink', name: 'Cotton candy cardigan', category: 'outer', kind: 'cardigan', color: '#FFC2DC', weather: ['sunny', 'cold', 'rainy'], occasions: ['date', 'school', 'casual'] },
  { id: 'd-puffer-lav', name: 'Lavender puffer', category: 'outer', kind: 'puffer', color: '#C4B2F7', weather: ['cold'], occasions: ['casual', 'school', 'sporty'] },

  // Shoes
  { id: 'd-sneakers-white', name: 'Chunky white sneakers', category: 'shoes', kind: 'sneakers', color: '#FAFAFA', weather: ['sunny', 'hot', 'rainy', 'cold'], occasions: ['casual', 'school', 'sporty', 'date'] },
  { id: 'd-sneakers-pink', name: 'Platform pink sneakers', category: 'shoes', kind: 'sneakers', color: '#FF8FC0', weather: ['sunny', 'hot'], occasions: ['casual', 'party'] },
  { id: 'd-boots-black', name: 'Black combat boots', category: 'shoes', kind: 'boots', color: '#28252D', weather: ['cold', 'rainy'], occasions: ['casual', 'party', 'school'] },
  { id: 'd-sandals-tan', name: 'Strappy tan sandals', category: 'shoes', kind: 'sandals', color: '#D9AE7E', weather: ['hot', 'sunny'], occasions: ['casual', 'date'] },
  { id: 'd-mj-red', name: 'Cherry Mary Janes', category: 'shoes', kind: 'maryjanes', color: '#D8324F', weather: ['sunny', 'cold'], occasions: ['date', 'party', 'school'] },

  // Extras
  { id: 'd-bow-pink', name: 'Pink satin bow', category: 'accessory', kind: 'bow', color: '#FF9EC7', weather: [...ALL_WEATHER], occasions: ['casual', 'school', 'date', 'party'] },
  { id: 'd-bow-lilac', name: 'Lilac velvet bow', category: 'accessory', kind: 'bow', color: '#BDA6F2', weather: ['sunny', 'rainy', 'cold'], occasions: ['school', 'date', 'casual'] },
  { id: 'd-cap-mint', name: 'Mint baseball cap', category: 'accessory', kind: 'cap', color: '#8EEBC8', weather: ['sunny', 'hot'], occasions: ['casual', 'sporty'] },
  { id: 'd-beanie-red', name: 'Cherry beanie', category: 'accessory', kind: 'beanie', color: '#E2475F', weather: ['cold'], occasions: ['casual', 'school'] },
  { id: 'd-bucket-butter', name: 'Butter bucket hat', category: 'accessory', kind: 'bucket', color: '#FFE98A', weather: ['sunny', 'hot', 'rainy'], occasions: ['casual', 'party'] },
  { id: 'd-shades-pink', name: 'Heart shades', category: 'accessory', kind: 'sunglasses', color: '#FF6FAE', weather: ['sunny', 'hot'], occasions: ['party', 'casual', 'date'] },
  { id: 'd-bag-lilac', name: 'Lilac baguette bag', category: 'accessory', kind: 'bag', color: '#A98BFF', weather: [...ALL_WEATHER], occasions: ['date', 'party', 'casual'] },
]
