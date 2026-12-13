import { sfx } from '../lib/sound'
import { useStore } from '../store'
import { DEFAULT_DOLL_NAME, type Build, type HairStyle } from '../types'

const SKINS = ['#FFE4D2', '#F6D2B8', '#E8B48F', '#C98E66', '#9C6644', '#6B4430']
const HAIR_COLORS = ['#2B1E1A', '#5B3A2E', '#A8673B', '#F2CF7E', '#FF9EC7', '#A98BFF']
const HAIR_STYLES: [HairStyle, string][] = [
  ['buns', 'Space buns'],
  ['bob', 'Bob'],
  ['pony', 'Ponytail'],
  ['short', 'Short'],
]
const BUILDS: [Build, string][] = [
  ['slim', 'Slim'],
  ['regular', 'Regular'],
  ['curvy', 'Curvy'],
]

function Swatches({ label, values, value, onPick }: { label: string; values: string[]; value: string; onPick: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-pixel">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {values.map((v, i) => (
          <button
            key={v}
            type="button"
            aria-label={`${label} option ${i + 1}`}
            aria-pressed={v === value}
            onClick={() => {
              sfx.pop()
              onPick(v)
            }}
            className="h-9 w-9 rounded-full border-2 border-grape transition-transform hover:scale-110 aria-pressed:scale-110 aria-pressed:ring-[3px] aria-pressed:ring-bubblegum aria-pressed:ring-offset-2 aria-pressed:ring-offset-milk"
            style={{ background: v }}
          />
        ))}
      </div>
    </fieldset>
  )
}

export function MeWindow() {
  const me = useStore((s) => s.me)
  const setMe = useStore((s) => s.setMe)
  const openWindow = useStore((s) => s.openWindow)

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4 text-sm scroll-cute">
      <label className="flex flex-col gap-1.5">
        <span className="font-pixel">Name</span>
        <input
          className="field font-bold"
          value={me.name}
          maxLength={30}
          onChange={(e) => setMe({ name: e.target.value })}
          onBlur={(e) => !e.target.value.trim() && setMe({ name: DEFAULT_DOLL_NAME })}
          placeholder={DEFAULT_DOLL_NAME}
        />
      </label>
      <p className="text-grape-soft">Make the doll look like you. Changes show up in the dressing room right away.</p>
      <Swatches label="Skin tone" values={SKINS} value={me.skin} onPick={(skin) => setMe({ skin })} />
      <fieldset>
        <legend className="mb-1.5 font-pixel">Hair style</legend>
        <div className="flex flex-wrap gap-1.5">
          {HAIR_STYLES.map(([v, label]) => (
            <button
              key={v}
              type="button"
              className="chip"
              aria-pressed={me.hairStyle === v}
              onClick={() => {
                sfx.swoosh()
                setMe({ hairStyle: v })
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <Swatches label="Hair color" values={HAIR_COLORS} value={me.hairColor} onPick={(hairColor) => setMe({ hairColor })} />
      <fieldset>
        <legend className="mb-1.5 font-pixel">Body</legend>
        <div className="flex flex-wrap gap-1.5">
          {BUILDS.map(([v, label]) => (
            <button
              key={v}
              type="button"
              className="chip"
              aria-pressed={me.build === v}
              onClick={() => {
                sfx.pop()
                setMe({ build: v })
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <button type="button" className="btn btn-pink mt-auto self-start" onClick={() => openWindow('dressing')}>
        Show my doll
      </button>
    </div>
  )
}
