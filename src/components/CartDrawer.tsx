import { useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, Navigate } from 'react-router-dom'
import { MessageCircle, Minus, Plus } from 'lucide-react'
import { FALLBACK_PRODUCTS } from '../data/catalog'
import { cartTotalXaf, formatXaf, useCart } from '../store/cart'
import './CartDrawer.css'

const BRANCHES = [
  { name: 'S-Bend Mile 3', phone: '237682299735' },
  { name: 'Sonac Street', phone: '237650381612' },
]

type Mode = 'venue' | 'delivery'
type ContactDraft = { name: string; phone: string; mobileMoney: boolean }

// Keep contact fields while the customer visits the branch selector in this app session.
let contactDraft: ContactDraft = { name: '', phone: '', mobileMoney: false }

function OrderBar({ amount, children }: { amount: string; children: React.ReactNode }) {
  return (
    <div className="order-action-bar">
      <div className="order-action-inner"><strong>{amount}</strong>{children}</div>
    </div>
  )
}

export function OrderPage() {
  const { lines, add, dec, orderMode, setOrderMode } = useCart()
  const count = lines.reduce((sum, line) => sum + line.qty, 0)
  const subtotal = formatXaf(cartTotalXaf(lines))
  const checkoutPath = orderMode === 'delivery' ? '/checkout/delivery' : '/checkout/pickup'

  return (
    <section className="order-page" aria-labelledby="order-heading">
      <Helmet><title>Your order | ROMZ</title></Helmet>
      {!count ? (
        <>
          <div className="order-empty">
            <svg width="88" height="88" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 22 L24 44 L34 22 Z" />
            </svg>
            <p className="order-tag">Your order</p>
            <h1 id="order-heading" className="order-display font-headline">Nothing in your order yet</h1>
            <p className="order-empty-copy">Add a scoop, a pack or a bite from the menu. Your cone fills as you go.</p>
          </div>
          <OrderBar amount={subtotal}><Link to="/menu" className="order-btn">Browse menu</Link></OrderBar>
        </>
      ) : (
        <>
          <p className="order-tag">{count} {count === 1 ? 'item' : 'items'}</p>
          <h1 id="order-heading" className="order-display font-headline">Your order</h1>
          <ul className="order-lines">
            {lines.map(({ item, qty, metadata }) => {
              const title = metadata?.server || item.name
              const extras = [...(metadata?.flavors ?? []), ...(metadata?.toppings ?? [])]
              const fallback = FALLBACK_PRODUCTS.find((product) => product.id === (metadata ? 'custom-ice-cream' : item.id))
              const image = item.imageUrl || fallback?.imageUrl || '/optimized/product-placeholder.webp'
              return (
                <li key={item.id}>
                  <img src={image} alt="" width="64" height="64" />
                  <div className="order-item">
                    <h2>{title}</h2>
                    {extras.length > 0 && <p>{extras.join(' · ')}</p>}
                    <strong>{formatXaf(item.priceXaf)}</strong>
                  </div>
                  <div className="order-stepper">
                    <button type="button" aria-label={`Decrease quantity of ${title}`} onClick={() => dec(item.id)}><Minus size={17} /></button>
                    <span aria-label={`Quantity ${qty}`}>{qty}</span>
                    <button type="button" aria-label={`Increase quantity of ${title}`} onClick={() => add(item)}><Plus size={17} /></button>
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="order-subtotal"><span>Subtotal</span><strong>{subtotal}</strong></div>
          <nav className="order-fulfilment" aria-label="Choose order type">
            <Link to="/checkout/pickup" className="order-btn order-primary" onClick={() => setOrderMode('venue')}>Pick up at a branch</Link>
            <Link to="/checkout/delivery" className="order-btn order-outline" onClick={() => setOrderMode('delivery')}>Deliver to me instead</Link>
          </nav>
          <OrderBar amount={`Subtotal · ${subtotal}`}><Link to={checkoutPath} className="order-btn">Checkout</Link></OrderBar>
        </>
      )}
    </section>
  )
}

export function CheckoutPage({ mode }: { mode: Mode }) {
  const { lines, setOrderMode, selectedBranchPhone, deliveryDetails, setDeliveryDetails, prefilledAddress, note, setNote } = useCart()
  const [contact, setContact] = useState(() => contactDraft)
  const form = useRef<HTMLFormElement>(null)
  const delivery = mode === 'delivery'
  const title = delivery ? 'Delivery checkout' : 'Pickup checkout'
  const branch = BRANCHES.find(({ phone }) => phone === selectedBranchPhone.replace(/^00/, '')) || BRANCHES[0]
  const details = deliveryDetails || { quarter: '', street: prefilledAddress, landmark: '' }
  const street = [details.street, details.landmark].filter(Boolean).join(', ')
  const payments = [delivery ? 'Cash on Delivery' : 'Pay at Venue', 'Mobile Money']
  const payment = contact.mobileMoney ? payments[1] : payments[0]
  const subtotal = formatXaf(cartTotalXaf(lines))
  const hasLines = lines.length > 0

  useEffect(() => { if (hasLines) setOrderMode(mode) }, [hasLines, mode, setOrderMode])

  useEffect(() => {
    const checkout = form.current
    if (!checkout) return
    // WhatsApp accepts the order text. The radio group is only for local payment selection.
    const keepOrderText = (event: FormDataEvent) => event.formData.delete('payment')
    checkout.addEventListener('formdata', keepOrderText)
    return () => checkout.removeEventListener('formdata', keepOrderText)
  }, [hasLines])

  function updateContact(change: Partial<ContactDraft>) {
    contactDraft = { ...contact, ...change }
    setContact(contactDraft)
  }

  if (!hasLines) return <Navigate to="/order" replace />

  const message = [
    '*NEW ORDER — ROMZ*',
    '',
    `Name: ${contact.name.trim()}`,
    `Phone: ${contact.phone.trim()}`,
    delivery ? `Delivery from: ${branch.name}` : `Pickup at: ${branch.name}`,
    ...(delivery ? [`Quarter: ${details.quarter.trim()}`, `Delivery address: ${street.trim()}`] : []),
    `Payment: ${payment}`,
    '',
    '*Items ordered*',
    ...lines.map(({ item, qty, metadata }) => [
      `• ${qty} × ${metadata?.server || item.name} — ${formatXaf(item.priceXaf * qty)}`,
      metadata?.flavors?.length ? `  Flavours: ${metadata.flavors.join(', ')}` : '',
      metadata?.toppings?.length ? `  Toppings: ${metadata.toppings.join(', ')}` : '',
    ].filter(Boolean).join('\n')),
    '',
    delivery ? `*Subtotal: ${subtotal} + delivery*` : `*Total: ${subtotal}*`,
    ...(delivery ? ['Please confirm the delivery fee.'] : []),
    ...(note.trim() ? [`Note: ${note.trim()}`] : []),
    'Please confirm my order. Thank you!',
  ].join('\n')

  return (
    <section className="order-page order-checkout" aria-labelledby="checkout-heading">
      <Helmet><title>{title} | ROMZ</title></Helmet>
      <p className="order-tag">{delivery ? 'Delivery from Bamenda' : 'Pick up at your branch'}</p>
      <h1 id="checkout-heading" className="order-display font-headline">{title}</h1>
      <form ref={form} id="romz-checkout" className="order-fields" action={`https://wa.me/${branch.phone}`} method="get" target="_blank" rel="noopener noreferrer"
        onSubmit={(event) => {
          const address = event.currentTarget.querySelector<HTMLTextAreaElement>('#order-address')
          if (address && !address.value.trim()) {
            event.preventDefault()
            address.setCustomValidity('Enter your delivery address.')
            address.reportValidity()
          }
        }}>
        <input type="hidden" name="text" value={message} />
        <div className="order-branch">
          <div><p className="order-tag">{delivery ? 'Sent from' : 'Branch'}</p><strong>{branch.name}</strong></div>
          <Link to={delivery ? '/pickup?returnTo=delivery' : '/pickup'} aria-label="Change branch">Change</Link>
        </div>

        <label className="order-field"><span className="order-tag">Full name</span>
          <input required type="text" pattern={'.*\\S.*'} autoComplete="name" value={contact.name} placeholder="Your name"
            onChange={(event) => updateContact({ name: event.target.value })} />
        </label>
        <label className="order-field"><span className="order-tag">Phone</span>
          <input required type="tel" autoComplete="tel" pattern={String.raw`\+?[0-9](?:[\s\(\)\.\-]*[0-9]){6,14}`} title="Enter a phone number with 7 to 15 digits."
            placeholder="+237 6" value={contact.phone} onChange={(event) => updateContact({ phone: event.target.value })} />
        </label>
        {delivery && <>
          <label className="order-field"><span className="order-tag">Quarter</span>
            <input required type="text" pattern={'.*\\S.*'} autoComplete="address-level3" placeholder="Quarter, Bamenda"
              value={details.quarter} onChange={(event) => setDeliveryDetails({ ...details, quarter: event.target.value })} />
          </label>
          <label className="order-field"><span className="order-tag" id="order-address-label">Delivery address</span>
            <textarea required id="order-address" aria-labelledby="order-address-label" autoComplete="street-address" rows={2} placeholder="House, street, landmark" value={street}
              onChange={(event) => { event.currentTarget.setCustomValidity(''); setDeliveryDetails({ ...details, street: event.target.value, landmark: '' }) }} />
          </label>
        </>}
        <fieldset className="order-payments">
          <legend className="order-tag">Payment</legend>
          {payments.map((option) => <label key={option}>
            <input type="radio" name="payment" value={option} checked={payment === option}
              onChange={() => updateContact({ mobileMoney: option === 'Mobile Money' })} />
            {option}
          </label>)}
        </fieldset>
        <label className="order-field"><span className="order-tag" id="order-note-label">Note (optional)</span>
          <textarea aria-labelledby="order-note-label" rows={delivery ? 2 : 3} value={note} placeholder={delivery ? 'Ring the bell twice' : 'Extra sprinkles, no nuts'}
            onChange={(event) => setNote(event.target.value)} />
        </label>
        {delivery && <p className="order-tag">Delivery fee confirmed on WhatsApp</p>}
      </form>
      <OrderBar amount={delivery ? `${subtotal} + delivery` : subtotal}>
        <button type="submit" form="romz-checkout" className="order-btn"><MessageCircle size={19} aria-hidden="true" />Send on WhatsApp</button>
      </OrderBar>
    </section>
  )
}
