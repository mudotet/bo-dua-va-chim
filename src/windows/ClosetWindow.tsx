import { motion } from 'framer-motion'
import { useState, type MouseEvent } from 'react'
import { burstAt } from '../components/burst'
import { ClothSticker } from '../components/ClothSticker'
import { sfx } from '../lib/sound'
import { useStore } from '../store'
import { CATEGORIES, CATEGORY_LABEL, type Category, type ClothingItem } from '../types'
import { ItemEditor } from './ItemEditor'

type Filter = Category | 'all'

export function ClosetWindow() {
  const items = useStore((s) => s.items)
  const outfit = useStore((s) => s.outfit)
  const wear = useStore((s) => s.wear)
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<ClothingItem | 'new' | null>(null)

  const visible = filter === 'all' ? items : items.filter((i) => i.category === filter)
  const wornIds = new Set(Object.values(outfit))

  const toggle = (item: ClothingItem, e: MouseEvent<HTMLButtonElement>) => {
    if (wornIds.has(item.id)) sfx.unswoosh()
    else {
      sfx.dress()
      burstAt(e)
    }
    wear(item)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b-2 border-grape bg-blush/60 p-2" role="group" aria-label="Filter by category">
        {(['all', ...CATEGORIES] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            className="chip"
            aria-pressed={filter === f}
            onClick={() => {
              sfx.hanger()
              setFilter(f)
            }}
          >
            {f === 'all' ? 'All' : CATEGORY_LABEL[f]}{' '}
            <span className="text-grape-soft">{f === 'all' ? items.length : items.filter((i) => i.category === f).length}</span>
          </button>
        ))}
        <button
          type="button"
          className="btn btn-mint ml-auto text-sm"
          onClick={() => {
            sfx.pop()
            setEditing('new')
          }}
        >
          + Add item
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 scroll-cute">
        {visible.length === 0 ? (
          <div className="grid h-full place-items-center text-center">
            <div>
              <p className="font-pixel text-lg">Nothing here yet</p>
              <p className="mb-3 text-sm text-grape-soft">Add your first {filter === 'all' ? 'piece of clothing' : CATEGORY_LABEL[filter as Category].toLowerCase()} to start mixing.</p>
              <button type="button" className="btn btn-mint" onClick={() => setEditing('new')}>
                + Add item
              </button>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(118px,1fr))] gap-3">
            {visible.map((item) => {
              const on = wornIds.has(item.id)
              return (
                <li key={item.id} className="relative">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    whileHover={{ rotate: -1.5, y: -2 }}
                    transition={{ type: 'spring', stiffness: 600, damping: 20 }}
                    onClick={(e) => toggle(item, e)}
                    aria-pressed={on}
                    aria-label={`${on ? 'Take off' : 'Wear'} ${item.name}`}
                    className={`flex w-full flex-col items-center rounded-xl border-2 border-grape p-2 pb-1.5 text-center ${on ? 'bg-butter shadow-[inset_0_-4px_0_rgba(59,37,96,0.15)]' : 'bg-white shadow-[3px_3px_0_rgba(59,37,96,0.18)]'}`}
                  >
                    <ClothSticker kind={item.kind} color={item.color} photo={item.photo} className="aspect-square w-full max-w-24" />
                    <span className="mt-1 line-clamp-2 text-xs leading-tight">{item.name}</span>
                  </motion.button>
                  {on && (
                    <span className="pointer-events-none absolute -left-1.5 -top-1.5 rounded-full border-2 border-grape bg-bubblegum px-1.5 font-pixel text-[10px] text-grape">
                      on
                    </span>
                  )}
                  <button
                    type="button"
                    className="tb-btn absolute -right-1.5 -top-1.5 !h-6 !w-6 bg-white"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => {
                      sfx.pop()
                      setEditing(item)
                    }}
                  >
                    ✎
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {editing && <ItemEditor item={editing === 'new' ? null : editing} defaultCategory={filter === 'all' ? 'top' : filter} onClose={() => setEditing(null)} />}
    </div>
  )
}
