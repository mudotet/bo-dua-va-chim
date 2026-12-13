import { useState } from 'react'
import { ClothSticker } from '../components/ClothSticker'
import { useToast } from '../components/toast'
import { sfx } from '../lib/sound'
import { useStore } from '../store'
import { CATEGORIES, DAYS, DAY_LABEL, type ClothingItem, type Day, type Look } from '../types'

const TODAY: Day = DAYS[(new Date().getDay() + 6) % 7]

/** Little fanned-out pile of stickers for a look. */
function Collage({ look, items, size = 'md' }: { look: Look; items: Map<string, ClothingItem>; size?: 'sm' | 'md' }) {
  const pieces = CATEGORIES.map((c) => (look.outfit[c] ? items.get(look.outfit[c]!) : undefined)).filter(Boolean) as ClothingItem[]
  const px = size === 'sm' ? 'h-9 w-9 -ml-3 first:ml-0' : 'h-14 w-14 -ml-5 first:ml-0'
  if (!pieces.length) return <span className="text-xs text-grape-soft">Items were removed</span>
  return (
    <div className="flex items-center">
      {pieces.map((p, i) => (
        <span key={p.id} style={{ transform: `rotate(${(i % 2 ? 1 : -1) * (4 + i * 2)}deg)` }} className={`inline-block ${px}`}>
          <ClothSticker kind={p.kind} color={p.color} photo={p.photo} className="h-full w-full" title={p.name} />
        </span>
      ))}
    </div>
  )
}

export function LookbookWindow() {
  const looks = useStore((s) => s.looks)
  const items = useStore((s) => s.items)
  const week = useStore((s) => s.week)
  const setOutfit = useStore((s) => s.setOutfit)
  const deleteLook = useStore((s) => s.deleteLook)
  const planDay = useStore((s) => s.planDay)
  const openWindow = useStore((s) => s.openWindow)
  const toast = useToast((s) => s.show)
  const [tab, setTab] = useState<'looks' | 'week'>('looks')

  const byId = new Map(items.map((i) => [i.id, i]))
  const lookById = new Map(looks.map((l) => [l.id, l]))

  const tryOn = (look: Look) => {
    // only keep items that still exist in the closet
    const outfit = { ...look.outfit }
    for (const c of CATEGORIES) if (outfit[c] && !byId.has(outfit[c]!)) outfit[c] = null
    setOutfit(outfit)
    sfx.dress()
    openWindow('dressing')
    toast(`Wearing “${look.name}”`)
  }

  return (
    <div className="flex h-full flex-col">
      <div role="tablist" aria-label="Lookbook sections" className="flex shrink-0 gap-1 border-b-2 border-grape bg-blush/60 px-2 pt-2">
        {(
          [
            ['looks', `Saved looks (${looks.length})`],
            ['week', 'This week'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => {
              sfx.hanger()
              setTab(id)
            }}
            className={`-mb-[2px] rounded-t-lg border-2 border-grape px-3 py-1 font-pixel text-sm ${tab === id ? 'border-b-milk bg-milk' : 'bg-lilac/60'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 scroll-cute" role="tabpanel">
        {tab === 'looks' &&
          (looks.length === 0 ? (
            <div className="grid h-full place-items-center text-center">
              <div>
                <p className="font-pixel text-lg">No saved looks yet</p>
                <p className="text-sm text-grape-soft">Dress your doll, then press “Save look” in the dressing room.</p>
              </div>
            </div>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3">
              {looks.map((look) => (
                <li key={look.id} className="flex flex-col gap-2 rounded-xl border-2 border-grape bg-white p-3 shadow-[3px_3px_0_rgba(59,37,96,0.18)]">
                  <Collage look={look} items={byId} />
                  <div>
                    <p className="truncate font-pixel">{look.name}</p>
                    <p className="text-xs text-grape-soft">Saved {new Date(look.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <div className="mt-auto flex gap-1.5">
                    <button type="button" className="btn btn-mint flex-1 text-xs" onClick={() => tryOn(look)}>
                      Wear
                    </button>
                    <button
                      type="button"
                      className="btn text-xs"
                      aria-label={`Delete ${look.name}`}
                      onClick={() => {
                        sfx.unswoosh()
                        deleteLook(look.id)
                        toast(`Deleted “${look.name}”`)
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'week' && (
          <>
            {looks.length === 0 && <p className="mb-2 rounded-md border-2 border-grape bg-butter px-2 py-1 text-sm">Save a look first, then plan it for a day here.</p>}
            <ol className="flex flex-col gap-2">
              {DAYS.map((day) => {
                const look = week[day] ? lookById.get(week[day]!) : undefined
                const isToday = day === TODAY
                return (
                  <li
                    key={day}
                    className={`flex flex-wrap items-center gap-3 rounded-xl border-2 border-grape px-3 py-2 ${isToday ? 'bg-butter' : 'bg-white'}`}
                  >
                    <div className="w-24 shrink-0">
                      <p className="font-pixel">{DAY_LABEL[day]}</p>
                      {isToday && <p className="text-xs">today</p>}
                    </div>
                    <div className="min-w-16 flex-1">{look ? <Collage look={look} items={byId} size="sm" /> : <span className="text-sm text-grape-soft">Nothing planned</span>}</div>
                    <label className="sr-only" htmlFor={`plan-${day}`}>
                      Look for {DAY_LABEL[day]}
                    </label>
                    <select
                      id={`plan-${day}`}
                      className="field max-w-44 text-sm"
                      value={week[day] ?? ''}
                      disabled={looks.length === 0}
                      onChange={(e) => {
                        sfx.pop()
                        planDay(day, e.target.value || null)
                      }}
                    >
                      <option value="">— nothing —</option>
                      {looks.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                    {look && (
                      <button type="button" className="btn btn-mint text-xs" onClick={() => tryOn(look)}>
                        Wear
                      </button>
                    )}
                  </li>
                )
              })}
            </ol>
          </>
        )}
      </div>
    </div>
  )
}
