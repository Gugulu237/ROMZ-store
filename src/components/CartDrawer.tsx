import { useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, MapPin, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cartTotalXaf, formatXaf, useCart } from '../store/cart'
import { FALLBACK_PRODUCTS } from '../data/catalog'
import './CartDrawer.css'

const BRANCHES = [
  { name: 'S-Bend Mile 3', phone: '237682299735' },
  { name: 'Sonac Street', phone: '237650381612' },
]

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lines, add, dec, remove, clear, orderMode, setOrderMode, prefilledAddress, setPrefilledAddress,
    selectedBranchPhone, setSelectedBranchPhone, note, setNote } = useCart()
  const [checkout, setCheckout] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [payment, setPayment] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const scrollArea = useRef<HTMLDivElement>(null)
  const formId = useId()
  const titleId = useId()
  const total = cartTotalXaf(lines)
  const count = lines.reduce((sum, line) => sum + line.qty, 0)
  const enteringDetails = checkout && count > 0
  const branch = BRANCHES.find((entry) => entry.phone === selectedBranchPhone.replace(/^00/, ''))
  const paymentMethod = payment || (orderMode === 'delivery' ? 'Cash on Delivery' : 'Pay at Venue')

  useEffect(() => {
    const panel = dialog.current
    if (!open || !panel) return
    const overflow = document.body.style.overflow
    panel.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      panel.close()
      document.body.style.overflow = overflow
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    scrollArea.current?.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [open, enteringDetails])

  function close() {
    setCheckout(false)
    onClose()
  }

  const message = [
    '*NEW ORDER — ROMZ*',
    '',
    `Name: ${name.trim()}`,
    `Phone: ${phone.trim()}`,
    `Branch: ${branch?.name ?? ''}`,
    orderMode === 'delivery' ? `Delivery to: ${prefilledAddress.trim()}` : 'Branch pickup',
    `Payment: ${paymentMethod}`,
    '',
    '*Items ordered*',
    ...lines.map(({ item, qty, metadata }) => [
      `• ${qty} × ${metadata?.server || item.name} — ${formatXaf(item.priceXaf * qty)}`,
      metadata?.flavors?.length ? `  Flavours: ${metadata.flavors.join(', ')}` : '',
      metadata?.toppings?.length ? `  Toppings: ${metadata.toppings.join(', ')}` : '',
    ].filter(Boolean).join('\n')),
    '',
    `*Total: ${formatXaf(total)}*`,
    ...(note.trim() ? [`Special request: ${note.trim()}`] : []),
    'Please confirm my order. Thank you!',
  ].join('\n')

  return (
    <dialog ref={dialog} className="order-dialog" aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === event.currentTarget) close() }}>
      <div className="order-panel">
        <header className="order-header">
          {enteringDetails &&
            <button type="button" className="order-icon" aria-label="Back to your order" onClick={() => setCheckout(false)}>
              <ArrowLeft size={20} />
            </button>}
          <h2 ref={heading} tabIndex={-1} id={titleId} className="font-headline">
            {enteringDetails ? 'Checkout' : 'Your order'}
          </h2>
          <button type="button" className="order-icon" aria-label="Close cart" onClick={close}><X size={21} /></button>
        </header>

        <div ref={scrollArea} className="order-body">
          {count === 0 ? (
            <div className="order-empty">
              <span className="order-empty-icon"><ShoppingBag size={30} /></span>
              <h3 className="font-headline">Your order is empty</h3>
              <Link className="btn-blue" to="/menu" onClick={close}>Browse the menu <ArrowRight size={16} /></Link>
            </div>
          ) : enteringDetails ? (
            <form id={formId} className="order-form" action={`https://wa.me/${branch?.phone ?? ''}`} method="get" target="_blank" rel="noopener noreferrer">
              <input type="hidden" name="text" value={message} />
              <fieldset className="order-modes">
                <legend>How would you like your order?</legend>
                <div>
                  {(['delivery', 'venue'] as const).map((mode) => (
                    <button key={mode} type="button" aria-pressed={mode === orderMode}
                      onClick={() => { if (mode !== orderMode) { setOrderMode(mode); setPayment('') } }}>
                      {mode === 'delivery' ? <Truck size={17} /> : <MapPin size={17} />}
                      {mode === 'delivery' ? 'Delivery' : 'Pickup'}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label>Branch
                <select required value={branch?.phone ?? ''} onChange={(event) => setSelectedBranchPhone(event.target.value)}>
                  <option value="" disabled>Choose a branch</option>
                  {BRANCHES.map((entry) => <option key={entry.phone} value={entry.phone}>{entry.name}</option>)}
                </select>
              </label>
              {orderMode === 'delivery' &&
                <label>Delivery address
                  <input required pattern={'.*\\S.*'} autoComplete="street-address" placeholder="Quarter, street or nearby landmark"
                    value={prefilledAddress} onChange={(event) => setPrefilledAddress(event.target.value)} />
                </label>}
              <label>Your name
                <input required pattern={'.*\\S.*'} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <label>Phone number
                <input required pattern={'.*\\S.*'} type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
              </label>
              <label>Payment method
                <select value={paymentMethod} onChange={(event) => setPayment(event.target.value)}>
                  <option>Cash on Delivery</option><option>Pay at Venue</option><option>Mobile Money</option>
                </select>
              </label>
              <details className="order-note">
                <summary>Special request (optional)</summary>
                <label className="sr-only" htmlFor={`${formId}-note`}>Special request</label>
                <textarea id={`${formId}-note`} rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
              </details>
            </form>
          ) : (
            <>
              <div className="order-list-heading">
                <span>{count} {count === 1 ? 'item' : 'items'}</span>
                <button type="button" onClick={clear}>Clear order</button>
              </div>
              <ul className="order-lines">
                {lines.map(({ item, qty, metadata }) => {
                  const title = metadata?.server || item.name
                  const extras = [...(metadata?.flavors ?? []), ...(metadata?.toppings ?? [])]
                  const catalogId = metadata ? 'custom-ice-cream' : item.id
                  const image = item.imageUrl || FALLBACK_PRODUCTS.find((product) => product.id === catalogId)?.imageUrl
                  return (
                    <li key={item.id}>
                      <div className="order-line-heading">
                        {image && <img src={image} alt="" width="60" height="60" />}
                        <div>
                          <h3>{title}</h3>
                          {extras.length > 0 && <p>{extras.join(' · ')}</p>}
                          <strong>{formatXaf(item.priceXaf)}{qty > 1 ? ' each' : ''}</strong>
                        </div>
                      </div>
                      <div className="order-line-actions">
                        <div className="order-stepper">
                          <button type="button" aria-label={`Decrease quantity of ${title}`} onClick={() => dec(item.id)}><Minus size={16} /></button>
                          <span>{qty}</span>
                          <button type="button" aria-label={`Increase quantity of ${title}`} onClick={() => add(item)}><Plus size={16} /></button>
                        </div>
                        <button type="button" className="order-remove" aria-label={`Remove ${title}`} onClick={() => remove(item.id)}><Trash2 size={16} /></button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>

        {count > 0 &&
          <footer className="order-footer">
            <div><span>Total</span><strong>{formatXaf(total)}</strong></div>
            {enteringDetails ? (
              <button type="submit" form={formId} className="btn-blue">Continue on WhatsApp <ArrowRight size={17} /></button>
            ) : (
              <button type="button" className="btn-blue" onClick={() => setCheckout(true)}>Continue to checkout <ArrowRight size={17} /></button>
            )}
          </footer>}
      </div>
    </dialog>
  )
}
