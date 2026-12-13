import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEMO_CLOSET } from './data/demoCloset'
import type { Locks } from './lib/shuffle'
import {
  DEFAULT_DOLL_NAME,
  EMPTY_OUTFIT,
  type Category,
  type ClothingItem,
  type Day,
  type Look,
  type Me,
  type Occasion,
  type Outfit,
  type Weather,
  type WindowId,
} from './types'

export interface WindowState {
  open: boolean
  z: number
}

interface State {
  items: ClothingItem[]
  outfit: Outfit
  locks: Locks
  weather: Weather
  occasion: Occasion
  looks: Look[]
  week: Partial<Record<Day, string>>
  me: Me
  volume: number
  muted: boolean
  windows: Record<WindowId, WindowState>
  focused: WindowId
  /** Increments every time the outfit changes, so the doll can do a little hop. */
  dressTick: number
  /** Highest street-show total so far (out of 50). */
  bestScore: number

  wear: (item: ClothingItem) => void
  takeOff: (cat: Category) => void
  setOutfit: (outfit: Outfit) => void
  toggleLock: (cat: Category) => void
  setWeather: (w: Weather) => void
  setOccasion: (o: Occasion) => void
  saveLook: (name: string) => Look
  deleteLook: (id: string) => void
  planDay: (day: Day, lookId: string | null) => void
  upsertItem: (item: ClothingItem) => void
  deleteItem: (id: string) => void
  resetCloset: () => void
  setMe: (patch: Partial<Me>) => void
  setVolume: (v: number) => void
  setMuted: (m: boolean) => void
  setBestScore: (n: number) => void
  openWindow: (id: WindowId) => void
  closeWindow: (id: WindowId) => void
  focusWindow: (id: WindowId) => void
}

const uid = () => Math.random().toString(36).slice(2, 10)

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      items: DEMO_CLOSET,
      outfit: { ...EMPTY_OUTFIT, top: 'd-tee-pink', bottom: 'd-jeans-light', shoes: 'd-sneakers-white' },
      locks: { top: false, bottom: false, outer: false, shoes: false, accessory: false },
      weather: 'sunny',
      occasion: 'casual',
      looks: [],
      week: {},
      me: { name: DEFAULT_DOLL_NAME, skin: '#F6D2B8', hairStyle: 'buns', hairColor: '#5B3A2E', build: 'regular' },
      volume: 0.6,
      muted: false,
      windows: {
        dressing: { open: true, z: 2 },
        closet: { open: true, z: 3 },
        shuffle: { open: false, z: 1 },
        runway: { open: false, z: 1 },
        lookbook: { open: false, z: 1 },
        me: { open: false, z: 1 },
      },
      focused: 'closet',
      dressTick: 0,
      bestScore: 0,

      wear: (item) =>
        set((s) => ({
          outfit: { ...s.outfit, [item.category]: s.outfit[item.category] === item.id ? null : item.id },
          dressTick: s.dressTick + 1,
        })),
      takeOff: (cat) => set((s) => ({ outfit: { ...s.outfit, [cat]: null }, dressTick: s.dressTick + 1 })),
      setOutfit: (outfit) => set((s) => ({ outfit, dressTick: s.dressTick + 1 })),
      toggleLock: (cat) => set((s) => ({ locks: { ...s.locks, [cat]: !s.locks[cat] } })),
      setWeather: (weather) => set({ weather }),
      setOccasion: (occasion) => set({ occasion }),
      saveLook: (name) => {
        const look: Look = { id: uid(), name, outfit: { ...get().outfit }, createdAt: Date.now() }
        set((s) => ({ looks: [look, ...s.looks] }))
        return look
      },
      deleteLook: (id) =>
        set((s) => ({
          looks: s.looks.filter((l) => l.id !== id),
          week: Object.fromEntries(Object.entries(s.week).filter(([, v]) => v !== id)),
        })),
      planDay: (day, lookId) =>
        set((s) => {
          const week = { ...s.week }
          if (lookId) week[day] = lookId
          else delete week[day]
          return { week }
        }),
      upsertItem: (item) =>
        set((s) => {
          const exists = s.items.some((i) => i.id === item.id)
          return { items: exists ? s.items.map((i) => (i.id === item.id ? item : i)) : [item, ...s.items] }
        }),
      deleteItem: (id) =>
        set((s) => {
          const outfit = { ...s.outfit }
          for (const k of Object.keys(outfit) as Category[]) if (outfit[k] === id) outfit[k] = null
          return { items: s.items.filter((i) => i.id !== id), outfit }
        }),
      resetCloset: () => set({ items: DEMO_CLOSET }),
      setMe: (patch) => set((s) => ({ me: { ...s.me, ...patch } })),
      setVolume: (volume) => set({ volume }),
      setMuted: (muted) => set({ muted }),
      setBestScore: (bestScore) => set({ bestScore }),
      openWindow: (id) =>
        set((s) => ({ windows: { ...s.windows, [id]: { open: true, z: topZ(s.windows) + 1 } }, focused: id })),
      closeWindow: (id) => set((s) => ({ windows: { ...s.windows, [id]: { ...s.windows[id], open: false } } })),
      focusWindow: (id) =>
        set((s) =>
          s.focused === id ? s : { windows: { ...s.windows, [id]: { ...s.windows[id], z: topZ(s.windows) + 1 } }, focused: id },
        ),
    }),
    {
      name: 'mudo-dressing',
      version: 2,
      // v1 had no doll name: keep everything the user saved and add the default name.
      migrate: (persisted, version) => {
        const s = persisted as { me?: Partial<Me> }
        if (version < 2 && s?.me) s.me = { ...s.me, name: s.me.name ?? DEFAULT_DOLL_NAME }
        return s as State
      },
      partialize: (s) => ({
        items: s.items,
        outfit: s.outfit,
        locks: s.locks,
        weather: s.weather,
        occasion: s.occasion,
        looks: s.looks,
        week: s.week,
        me: s.me,
        volume: s.volume,
        muted: s.muted,
        bestScore: s.bestScore,
      }),
    },
  ),
)

function topZ(w: Record<WindowId, WindowState>) {
  return Math.max(...Object.values(w).map((x) => x.z))
}

export const newId = uid
