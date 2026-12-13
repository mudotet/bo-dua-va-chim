import { motion } from 'framer-motion'
import { useEffect, useId, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { ClothSticker } from '../components/ClothSticker'
import { useToast } from '../components/toast'
import { sfx } from '../lib/sound'
import { newId, useStore } from '../store'
import {
  CATEGORIES,
  CATEGORY_LABEL,
  KINDS,
  KIND_LABEL,
  OCCASIONS,
  OCCASION_LABEL,
  WEATHERS,
  WEATHER_LABEL,
  type Category,
  type ClothingItem,
  type Kind,
  type Occasion,
  type Weather,
} from '../types'

const SWATCHES = ['#FFFFFF', '#2E2A33', '#A9A6AE', '#EFE2C8', '#FF9EC7', '#E2475F', '#FFE98A', '#8EEBC8', '#8EC5F2', '#6F93C4', '#BDA6F2', '#C9B78F']

/** Shrinks an uploaded photo to a 256px JPEG so it fits in localStorage. */
function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const size = 256
      const scale = Math.min(1, size / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(img.src)
      resolve(canvas.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => reject(new Error('That file is not an image we can read. Try a JPG or PNG.'))
    img.src = URL.createObjectURL(file)
  })
}

interface Props {
  item: ClothingItem | null
  defaultCategory: Category
  onClose: () => void
}

export function ItemEditor({ item, defaultCategory, onClose }: Props) {
  const upsertItem = useStore((s) => s.upsertItem)
  const deleteItem = useStore((s) => s.deleteItem)
  const toast = useToast((s) => s.show)
  const uid = useId()

  const [name, setName] = useState(item?.name ?? '')
  const [category, setCategory] = useState<Category>(item?.category ?? defaultCategory)
  const [kind, setKind] = useState<Kind>(item?.kind ?? KINDS[defaultCategory][0])
  const [color, setColor] = useState(item?.color ?? '#FF9EC7')
  const [weather, setWeather] = useState<Weather[]>(item?.weather ?? ['sunny'])
  const [occasions, setOccasions] = useState<Occasion[]>(item?.occasions ?? ['casual'])
  const [photo, setPhoto] = useState<string | undefined>(item?.photo)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const toggleIn = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Give this item a name so you can find it later.')
    if (weather.length === 0) return setError('Pick at least one kind of weather it works for.')
    if (occasions.length === 0) return setError('Pick at least one occasion it works for.')
    upsertItem({ id: item?.id ?? `u-${newId()}`, name: name.trim(), category, kind, color, weather, occasions, photo })
    sfx.chime()
    toast(item ? `Updated ${name.trim()}` : `Added ${name.trim()} to your closet`)
    onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-[900] grid place-items-center bg-grape/30 p-3" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 450, damping: 28 }}
        className="win flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden"
      >
        <header className="win-title flex h-9 shrink-0 items-center px-3">
          <h2 id={`${uid}-title`} className="flex-1">
            {item ? 'Edit item' : 'Add to closet'}
          </h2>
          <button type="button" className="tb-btn" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </header>

        <div className="grid min-h-0 gap-4 overflow-y-auto p-4 scroll-cute sm:grid-cols-[140px_1fr]">
          <div className="flex flex-col items-center gap-2">
            <div className="bevel-in grid aspect-square w-32 place-items-center rounded-lg bg-blush p-2">
              <ClothSticker kind={kind} color={color} photo={photo} className="h-full w-full" title={name || KIND_LABEL[kind]} />
            </div>
            <label className="btn cursor-pointer text-xs">
              {photo ? 'Change photo' : 'Add photo'}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  try {
                    setPhoto(await readPhoto(f))
                    setError(null)
                  } catch (err) {
                    setError((err as Error).message)
                  }
                }}
              />
            </label>
            {photo && (
              <button type="button" className="text-xs underline" onClick={() => setPhoto(undefined)}>
                Use drawing instead
              </button>
            )}
            <p className="text-center text-[11px] leading-snug text-grape-soft">The photo shows in your closet. The doll wears a {KIND_LABEL[kind].toLowerCase()} in your chosen color.</p>
          </div>

          <div className="flex flex-col gap-3 text-sm">
            <label className="flex flex-col gap-1">
              <span className="font-pixel">Name</span>
              <input className="field" value={name} maxLength={40} autoFocus onChange={(e) => setName(e.target.value)} placeholder="e.g. Grandma's green cardigan" />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="font-pixel">Category</span>
                <select
                  className="field"
                  value={category}
                  onChange={(e) => {
                    const c = e.target.value as Category
                    setCategory(c)
                    setKind(KINDS[c][0])
                  }}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABEL[c]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-pixel">Type</span>
                <select className="field" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                  {KINDS[category].map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABEL[k]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <fieldset className="flex flex-col gap-1">
              <legend className="mb-1 font-pixel">Color</legend>
              <div className="flex flex-wrap items-center gap-1.5">
                {SWATCHES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={`Color ${s}`}
                    aria-pressed={color.toLowerCase() === s.toLowerCase()}
                    onClick={() => {
                      sfx.tick()
                      setColor(s)
                    }}
                    className="h-7 w-7 rounded-full border-2 border-grape aria-pressed:ring-2 aria-pressed:ring-bubblegum aria-pressed:ring-offset-1"
                    style={{ background: s }}
                  />
                ))}
                <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full border-2 border-dashed border-grape" title="Custom color">
                  <span className="sr-only">Custom color</span>
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="absolute -inset-2 h-12 w-12 cursor-pointer opacity-0" />
                  <span aria-hidden className="grid h-full place-items-center text-xs">
                    +
                  </span>
                </label>
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-1 font-pixel">Good for weather</legend>
              <div className="flex flex-wrap gap-1.5">
                {WEATHERS.map((w) => (
                  <button key={w} type="button" className="chip" aria-pressed={weather.includes(w)} onClick={() => setWeather((l) => toggleIn(l, w))}>
                    {WEATHER_LABEL[w]}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-1 font-pixel">Good for</legend>
              <div className="flex flex-wrap gap-1.5">
                {OCCASIONS.map((o) => (
                  <button key={o} type="button" className="chip" aria-pressed={occasions.includes(o)} onClick={() => setOccasions((l) => toggleIn(l, o))}>
                    {OCCASION_LABEL[o]}
                  </button>
                ))}
              </div>
            </fieldset>

            {error && (
              <p role="alert" className="rounded-md border-2 border-grape bg-butter px-2 py-1 text-sm">
                {error}
              </p>
            )}
          </div>
        </div>

        <footer className="flex shrink-0 items-center gap-2 border-t-2 border-grape bg-blush/60 p-2">
          {item &&
            (confirmDelete ? (
              <>
                <span className="text-xs">Remove for good?</span>
                <button
                  type="button"
                  className="btn text-xs"
                  onClick={() => {
                    deleteItem(item.id)
                    sfx.unswoosh()
                    toast(`Removed ${item.name}`)
                    onClose()
                  }}
                >
                  Yes, remove
                </button>
              </>
            ) : (
              <button type="button" className="btn text-xs" onClick={() => setConfirmDelete(true)}>
                Remove item
              </button>
            ))}
          <button type="button" className="btn ml-auto text-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-mint text-sm">
            {item ? 'Save changes' : 'Add item'}
          </button>
        </footer>
      </motion.form>
    </div>,
    document.body,
  )
}
