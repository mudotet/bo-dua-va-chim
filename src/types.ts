export type Category = 'top' | 'bottom' | 'outer' | 'shoes' | 'accessory'

export const CATEGORIES: Category[] = ['top', 'bottom', 'outer', 'shoes', 'accessory']

export const CATEGORY_LABEL: Record<Category, string> = {
  top: 'Tops',
  bottom: 'Bottoms',
  outer: 'Outerwear',
  shoes: 'Shoes',
  accessory: 'Extras',
}

export const KINDS = {
  top: ['tee', 'tank', 'sweater', 'hoodie', 'blouse'],
  bottom: ['jeans', 'shorts', 'skirt', 'cargo'],
  outer: ['jacket', 'cardigan', 'puffer'],
  shoes: ['sneakers', 'boots', 'sandals', 'maryjanes'],
  accessory: ['bow', 'cap', 'beanie', 'bucket', 'sunglasses', 'bag'],
} as const satisfies Record<Category, readonly string[]>

export type Kind = (typeof KINDS)[Category][number]

export const KIND_LABEL: Record<Kind, string> = {
  tee: 'T-shirt',
  tank: 'Tank top',
  sweater: 'Sweater',
  hoodie: 'Hoodie',
  blouse: 'Blouse',
  jeans: 'Jeans',
  shorts: 'Shorts',
  skirt: 'Skirt',
  cargo: 'Cargo pants',
  jacket: 'Jacket',
  cardigan: 'Cardigan',
  puffer: 'Puffer',
  sneakers: 'Sneakers',
  boots: 'Boots',
  sandals: 'Sandals',
  maryjanes: 'Mary Janes',
  bow: 'Hair bow',
  cap: 'Cap',
  beanie: 'Beanie',
  bucket: 'Bucket hat',
  sunglasses: 'Sunglasses',
  bag: 'Shoulder bag',
}

export type Weather = 'sunny' | 'hot' | 'rainy' | 'cold'
export const WEATHERS: Weather[] = ['sunny', 'hot', 'rainy', 'cold']
export const WEATHER_LABEL: Record<Weather, string> = {
  sunny: '☀ Sunny',
  hot: '♨ Hot',
  rainy: '☂ Rainy',
  cold: '❄ Cold',
}

export type Occasion = 'casual' | 'school' | 'date' | 'party' | 'sporty'
export const OCCASIONS: Occasion[] = ['casual', 'school', 'date', 'party', 'sporty']
export const OCCASION_LABEL: Record<Occasion, string> = {
  casual: 'Casual',
  school: 'School / work',
  date: 'Date',
  party: 'Party',
  sporty: 'Sporty',
}

export interface ClothingItem {
  id: string
  name: string
  category: Category
  kind: Kind
  color: string
  weather: Weather[]
  occasions: Occasion[]
  /** Optional photo (data URL) shown on the closet card only. */
  photo?: string
}

export type Outfit = Record<Category, string | null>

export const EMPTY_OUTFIT: Outfit = { top: null, bottom: null, outer: null, shoes: null, accessory: null }

export interface Look {
  id: string
  name: string
  outfit: Outfit
  createdAt: number
}

export type Day = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
export const DAYS: Day[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
export const DAY_LABEL: Record<Day, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}

export type HairStyle = 'bob' | 'buns' | 'pony' | 'short'
export type Build = 'slim' | 'regular' | 'curvy'

export const DEFAULT_DOLL_NAME = 'Đặng Mai Chi'

export interface Me {
  name: string
  skin: string
  hairStyle: HairStyle
  hairColor: string
  build: Build
}

export type WindowId = 'dressing' | 'closet' | 'shuffle' | 'runway' | 'lookbook' | 'me'
