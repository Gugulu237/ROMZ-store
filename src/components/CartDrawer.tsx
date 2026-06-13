import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCart, formatXaf, cartTotalXaf } from '../store/cart'
import { buildWhatsAppLink } from '../lib/whatsapp'

const BRANCHES = [
  { name: 'S-Bend Mile 3', phone: '237650381612' },
  { name: 'Sonac Street', phone: '237682299735' },
]

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lines = useCart((s) => s.lines)
  const add = useCart((s) => s.add)
  const dec = useCart((s) => s.dec)
  const remove = useCart((s) => s.remove)
  const clear = useCart((s) => s.clear)
  const storedMode = useCart((s) => s.orderMode)
  const storedAddress = useCart((s) => s.prefilledAddress)
  const storedBranchPhone = useCart((s) => s.selectedBranchPhone)
  const total = cartTotalXaf(lines)

  const [mode, setMode] = useState<'delivery' | 'venue'>(storedMode)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState(storedAddress)
  const [whereAreYou, setWhereAreYou] = useState('')

  // Sync from store each time the drawer opens
  useEffect(() => {
    if (open) {
      setMode(storedMode)
      setAddress(storedAddress)
    }
  }, [open, storedMode, storedAddress])

  const preselectedBranch = BRANCHES.find((b) => b.phone === storedBranchPhone) ?? null
  const [payment, setPayment] = useState('Cash on Delivery')
  const [specialRequest, setSpecialRequest] = useState('')
  const [branchPickerOpen, setBranchPickerOpen] = useState(false)
  const [sent, setSent] = useState(false)

  const canSubmit =
    lines.length > 0 &&
    name.trim().length > 0 &&
    phone.trim().length > 0 &&
    (mode === 'venue' || address.trim().length > 0)

  const sendOrder = (branchPhone: string) => {
    const linesText = lines
      .map((l) => {
        let row = `• ${l.qty}× ${l.item.name} — ${formatXaf(l.item.priceXaf * l.qty)}`
        if (l.metadata) {
          if (l.metadata.flavors?.length) row += `\n  Flavors: ${l.metadata.flavors.join(', ')}`
          if (l.metadata.toppings?.length) row += `\n  Toppings: ${l.metadata.toppings.join(', ')}`
        }
        return row
      })
      .join('\n\n')

    const modeText =
      mode === 'delivery' ? `Delivery to: ${address}` : 'Takeaway'

    const msg = [
      `🍦 *NEW ORDER — ROMZ*`,
      `- - - - - - - - - - - - - - -`,
      ``,
      `👤 *Customer*`,
      `   Name: ${name}`,
      `   Phone: ${phone}`,
      ...(whereAreYou.trim() ? [`   📍 Location: ${whereAreYou.trim()}`] : []),
      ``,
      `🚚 *Order Type*`,
      `   ${modeText}`,
      ``,
      `💳 *Payment*`,
      `   ${payment}`,
      ``,
      `🛒 *Items Ordered*`,
      linesText,
      ``,
      `💰 *Total: ${formatXaf(total)}*`,
      ...(specialRequest.trim() ? [``, `📝 *Special Request*`, `   ${specialRequest.trim()}`] : []),
      ``,
      `- - - - - - - - - - - - - - -`,
      `Please confirm order. Thank you! 🙏`,
    ].join('\n')

    window.open(
      buildWhatsAppLink({ phoneE164: branchPhone, message: msg }),
      '_blank',
      'noopener,noreferrer',
    )

    setSent(true)
    setTimeout(() => {
      clear()
      setName('')
      setPhone('')
      setAddress('')
      setPayment('Cash on Delivery')
      setSpecialRequest('')
      setWhereAreYou('')
      setBranchPickerOpen(false)
      setSent(false)
      onClose()
    }, 1000)
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Drawer: bottom sheet on mobile, right panel on desktop */}
          <motion.div
            key="cart-drawer"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92vh] flex-col rounded-t-3xl bg-white shadow-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-0 md:w-[420px] md:max-h-none md:rounded-l-3xl md:rounded-tr-none md:rounded-br-none"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag size={18} className="text-romz-red" />
                <span className="font-headline text-base font-bold text-romz-text-dark">
                  Your Order
                </span>
                {lines.length > 0 && (
                  <span className="rounded-full bg-romz-red px-2 py-0.5 font-mono text-[10px] text-white">
                    {lines.reduce((s, l) => s + l.qty, 0)}
                  </span>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label="Close cart"
                className="flex size-9 items-center justify-center rounded-full border border-gray-200 text-romz-text-dark/50 transition-colors hover:text-romz-red"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {lines.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
                  <ShoppingBag size={40} className="text-gray-200" />
                  <p className="text-sm text-romz-text-dark/50">Your order is empty</p>
                  <Link
                    to="/menu"
                    onClick={onClose}
                    className="btn-blue px-6 py-2.5 text-sm"
                  >
                    Browse Menu →
                  </Link>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Cart lines */}
                  <div className="space-y-2">
                    {lines.map((l) => (
                      <div
                        key={l.item.id}
                        className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50 px-4 py-3"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="font-headline text-sm font-semibold text-romz-text-dark leading-tight line-clamp-2">
                            {l.item.name}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-romz-red">
                            {formatXaf(l.item.priceXaf * l.qty)}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            onClick={() => dec(l.item.id)}
                            className="flex size-7 items-center justify-center rounded-full border border-gray-200 bg-white text-xs text-romz-text-dark/60 hover:text-romz-red transition-colors"
                          >
                            −
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-semibold text-romz-text-dark">
                            {l.qty}
                          </span>
                          <button
                            onClick={() => add(l.item)}
                            className="flex size-7 items-center justify-center rounded-full border border-gray-200 bg-white text-xs text-romz-text-dark/60 hover:text-romz-red transition-colors"
                          >
                            +
                          </button>
                          <button
                            onClick={() => remove(l.item.id)}
                            className="ml-1 flex size-7 items-center justify-center rounded-full border border-romz-red/20 text-xs text-romz-red/50 hover:bg-romz-red/5 hover:text-romz-red transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Total */}
                  <div className="flex items-center justify-between rounded-2xl border border-romz-red/15 bg-romz-red/5 px-4 py-3">
                    <span className="font-mono text-xs uppercase tracking-widest text-romz-text-dark/60">
                      Total
                    </span>
                    <span className="font-headline text-base font-bold text-romz-red">
                      {formatXaf(total)}
                    </span>
                  </div>

                  <div className="h-px bg-gray-100" />

                  {/* Mode toggle */}
                  <div>
                    <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-romz-text-dark/50">
                      Order type
                    </div>
                    <div className="flex rounded-full border border-gray-200 p-1">
                      {(['delivery', 'venue'] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => setMode(m)}
                          className={[
                            'flex-1 rounded-full py-2 font-headline text-xs font-semibold transition-colors',
                            mode === m
                              ? 'bg-romz-red text-white'
                              : 'text-romz-text-dark/60',
                          ].join(' ')}
                        >
                          {m === 'delivery' ? 'Delivery' : 'Takeaway'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Fields */}
                  <div className="space-y-3">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-romz-text-dark outline-none placeholder:text-romz-text-dark/35 focus:border-romz-red/50"
                    />
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone number"
                      type="tel"
                      className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-romz-text-dark outline-none placeholder:text-romz-text-dark/35 focus:border-romz-red/50"
                    />
                    {mode === 'venue' && (
                      <input
                        value={whereAreYou}
                        onChange={(e) => setWhereAreYou(e.target.value)}
                        placeholder="Where are you now? (e.g. parking, gate, nearby road…)"
                        className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-romz-text-dark outline-none placeholder:text-romz-text-dark/35 focus:border-romz-red/50"
                      />
                    )}
                    {mode === 'delivery' && (
                      <input
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Delivery address (quarter, landmark)"
                        className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-romz-text-dark outline-none placeholder:text-romz-text-dark/35 focus:border-romz-red/50"
                      />
                    )}
                    <div>
                      <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-romz-text-dark/50">
                        Payment
                      </div>
                      <select
                        value={payment}
                        onChange={(e) => setPayment(e.target.value)}
                        className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-romz-text-dark outline-none focus:border-romz-red/50"
                      >
                        <option>Cash on Delivery</option>
                        <option>Pay at Venue</option>
                        <option>Mobile Money</option>
                      </select>
                    </div>
                    <div>
                      <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-romz-text-dark/50">
                        Special Request (Optional)
                      </div>
                      <textarea
                        value={specialRequest}
                        onChange={(e) => setSpecialRequest(e.target.value)}
                        placeholder="Allergies, extra spicy, no onions, side requests..."
                        rows={3}
                        className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-romz-text-dark outline-none placeholder:text-romz-text-dark/35 focus:border-romz-red/50"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {lines.length > 0 && (
              <div className="shrink-0 border-t border-gray-100 bg-white px-5 py-4">
                <div className="relative">
                  <button
                    disabled={!canSubmit}
                    onClick={() => preselectedBranch ? sendOrder(preselectedBranch.phone) : setBranchPickerOpen((v) => !v)}
                    className="btn-blue flex w-full items-center justify-between px-5 py-3.5 text-sm disabled:opacity-40"
                  >
                    <span>{sent ? 'Sent ✓' : 'Send Order on WhatsApp'}</span>
                    <span className="text-xs opacity-70">
                      {preselectedBranch ? `→ ${preselectedBranch.name}` : 'Pick branch ↑'}
                    </span>
                  </button>

                  {preselectedBranch && !sent && canSubmit && (
                    <button
                      onClick={() => setBranchPickerOpen((v) => !v)}
                      className="mt-1.5 w-full text-center font-mono text-[10px] text-romz-text-dark/40 hover:text-romz-red transition-colors"
                    >
                      Change branch ↕
                    </button>
                  )}

                  <AnimatePresence>
                    {branchPickerOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        className="absolute bottom-full left-0 right-0 mb-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
                      >
                        <div className="border-b border-gray-100 px-4 py-2.5 font-mono text-[9px] uppercase tracking-widest text-romz-text-dark/50">
                          Select your branch
                        </div>
                        {BRANCHES.map((b) => (
                          <button
                            key={b.name}
                            onClick={() => {
                              setBranchPickerOpen(false)
                              sendOrder(b.phone)
                            }}
                            className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-romz-red/5"
                          >
                            <span className="font-headline text-sm font-semibold text-romz-text-dark">
                              {b.name}
                            </span>
                            <span className="font-mono text-[10px] text-romz-red/60">
                              {preselectedBranch?.phone === b.phone ? '✓ Selected' : 'Select →'}
                            </span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <p className="mt-2.5 text-center font-mono text-[10px] text-romz-text-dark/40">
                  Order dispatched directly to staff via WhatsApp
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
