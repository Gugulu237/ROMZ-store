import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useCart, formatXaf } from '../store/cart'
import type { MenuItem } from '../store/cart'

const FLAVORS: Record<string, string[]> = {
  Nuts: ['Pistachio', 'Almonds', 'Hazelnuts', 'Peanut butter'],
  Fruits: ['Coconut', 'Pineapple', 'Strawberry', 'Caramelized Bananas', 'Mangoes'],
  Beans: ['Coffee', 'Chocolate', 'Vanilla'],
  Assorted: ['Biscoff', 'Dark cookies', 'Cookies and Cream', 'Salted Caramel'],
}

const TOPPINGS = [
  'Brownies bites', 'Vanilla crunches', 'Coconut sweet', 'Caramelized pineapple',
  'Sprinkles', 'Caramel syrup', 'Honey crumbs', 'Chocolate fudge/syrup',
  'Creamy vanilla sauce', 'Chocolate chips/crumble', 'Dark cookies crunchy',
  'Peanut butter crumble',
]

function Chip({
  label, active, disabled, onClick,
}: { label: string; active: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={[
        'rounded-full px-3 py-1.5 text-xs font-medium border transition-all duration-150',
        active
          ? 'bg-romz-red border-romz-red text-white shadow-sm'
          : 'bg-white border-gray-200 text-romz-text-dark hover:border-romz-red/40',
        disabled && !active ? 'opacity-30 pointer-events-none' : '',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

export function ComboSheet({ base, onClose }: { base: MenuItem | null; onClose: () => void }) {
  const addCustom = useCart((s) => s.addCustom)
  const [flavors, setFlavors] = useState<string[]>([])
  const [toppings, setToppings] = useState<string[]>([])
  const [qty, setQty] = useState(1)
  const [done, setDone] = useState(false)

  const toggle = (
    list: string[],
    item: string,
    limit: number,
    setter: (v: string[]) => void,
  ) => {
    if (list.includes(item)) setter(list.filter((x) => x !== item))
    else if (list.length < limit) setter([...list, item])
  }

  const handleClose = () => {
    setFlavors([])
    setToppings([])
    setQty(1)
    setDone(false)
    onClose()
  }

  const handleAdd = () => {
    if (!base || (flavors.length === 0 && toppings.length === 0)) return
    for (let i = 0; i < qty; i++) {
      addCustom(base, { server: base.name, flavors, toppings })
    }
    setDone(true)
    setTimeout(handleClose, 900)
  }

  const canAdd = base && (flavors.length > 0 || toppings.length > 0)

  return (
    <AnimatePresence>
      {base && (
        <>
          <motion.div
            key="combo-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={handleClose}
          />

          <motion.div
            key="combo-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90vh] flex-col rounded-t-3xl bg-white shadow-2xl md:inset-auto md:left-1/2 md:top-1/2 md:bottom-auto md:right-auto md:-translate-x-1/2 md:-translate-y-1/2 md:w-[540px] md:max-h-[82vh] md:rounded-3xl"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-5 py-4">
              <div>
                <div className="font-headline text-base font-bold text-romz-text-dark">
                  {base.name}
                </div>
                <div className="font-mono text-xs text-romz-red">
                  {formatXaf(base.priceXaf)} base
                </div>
              </div>
              <button
                onClick={handleClose}
                aria-label="Close"
                className="flex size-9 items-center justify-center rounded-full border border-gray-200 text-romz-text-dark/50 transition-colors hover:text-romz-red"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto px-5 py-6 space-y-8">
              {/* Flavors */}
              <section>
                <div className="mb-4 flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-romz-red text-white font-mono text-xs">
                    1
                  </span>
                  <h3 className="font-headline text-sm font-bold text-romz-text-dark">
                    Pick up to 2 flavors
                  </h3>
                  <span className="ml-auto font-mono text-[10px] text-romz-text-dark/40">
                    {flavors.length}/2
                  </span>
                </div>
                {Object.entries(FLAVORS).map(([cat, list]) => (
                  <div key={cat} className="mb-4">
                    <div className="mb-2 font-mono text-[9px] uppercase tracking-widest text-gray-400">
                      {cat}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {list.map((f) => (
                        <Chip
                          key={f}
                          label={f}
                          active={flavors.includes(f)}
                          disabled={flavors.length >= 2 && !flavors.includes(f)}
                          onClick={() => toggle(flavors, f, 2, setFlavors)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </section>

              {/* Toppings */}
              <section>
                <div className="mb-4 flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-romz-red text-white font-mono text-xs">
                    2
                  </span>
                  <h3 className="font-headline text-sm font-bold text-romz-text-dark">
                    Pick up to 2 toppings
                  </h3>
                  <span className="ml-auto font-mono text-[10px] text-romz-text-dark/40">
                    {toppings.length}/2
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {TOPPINGS.map((t) => (
                    <Chip
                      key={t}
                      label={t}
                      active={toppings.includes(t)}
                      disabled={toppings.length >= 2 && !toppings.includes(t)}
                      onClick={() => toggle(toppings, t, 2, setToppings)}
                    />
                  ))}
                </div>
              </section>
            </div>

            {/* Sticky footer */}
            <div className="shrink-0 border-t border-gray-100 bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 rounded-full border border-gray-200 px-1">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex size-9 items-center justify-center text-romz-text-dark/60 text-lg leading-none"
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-mono text-sm font-semibold text-romz-text-dark">
                    {qty}
                  </span>
                  <button
                    onClick={() => setQty((q) => q + 1)}
                    className="flex size-9 items-center justify-center text-romz-text-dark/60 text-lg leading-none"
                  >
                    +
                  </button>
                </div>

                <button
                  onClick={handleAdd}
                  disabled={!canAdd}
                  className={[
                    'btn-blue flex-1 py-3 text-sm transition-all disabled:opacity-40 disabled:grayscale',
                    done ? '!bg-green-600' : '',
                  ].join(' ')}
                >
                  {done ? 'Added ✓' : `Add to Order — ${formatXaf((base?.priceXaf ?? 0) * qty)}`}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
