import { useState } from 'react'
import { getShippingQuote } from '../lib/shippingApi'
import { SHIPPING_AREA } from '../lib/config'
import { formatPrice } from '../lib/itemStatus'
import { isOutsideContiguousUS, isZip } from '../lib/validate'
import FieldError from './FieldError'

/** "Estimate shipping to my ZIP" box on the item page (USPS retail prices) */
function ShippingEstimate({ item }) {
    const [zip, setZip] = useState('')
    const [state, setState] = useState('idle') // idle | loading | done | error
    const [result, setResult] = useState(null)
    const [error, setError] = useState('')

    if (item.pickupOnly) return null

    if (!(item.weightLb > 0)) {
        return (
            <section className="ship-estimate" aria-labelledby="ship-heading">
                <h2 id="ship-heading" className="item-page__subtitle">Shipping estimate</h2>
                <p className="item-page__muted">
                    We haven't weighed this one yet. Put your ZIP code in the question form below and we'll send you a quote.
                </p>
            </section>
        )
    }

    async function handleSubmit(e) {
        e.preventDefault()
        if (state === 'loading') return
        const value = zip.trim()
        if (!isZip(value)) {
            setError('Enter a 5-digit ZIP code, like 33602.')
            return
        }
        if (isOutsideContiguousUS(value)) {
            setError(`Sorry, we only ship within ${SHIPPING_AREA}.`)
            return
        }
        setError('')
        setState('loading')
        try {
            setResult(await getShippingQuote(item.id, value))
            setState('done')
        } catch (err) {
            // Messages from the server are already written for shoppers
            setError(err.message || "Couldn't get an estimate right now. Ask us below and we'll quote it.")
            setState('error')
        }
    }

    return (
        <section className="ship-estimate" aria-labelledby="ship-heading">
            <h2 id="ship-heading" className="item-page__subtitle">Shipping estimate</h2>

            <form className="ship-estimate__form" onSubmit={handleSubmit} noValidate>
                <label htmlFor="ship-zip" className="visually-hidden">Your ZIP code</label>
                <input
                    id="ship-zip"
                    className="control ship-estimate__input"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={10}
                    placeholder="Your ZIP code"
                    value={zip}
                    onChange={(e) => { setZip(e.target.value.replace(/[^\d-]/g, '')); setError('') }}
                    aria-invalid={error ? 'true' : undefined}
                    aria-describedby={error ? 'ship-zip-error' : undefined}
                />
                <button type="submit" className="btn btn--outline" disabled={state === 'loading'}>
                    {state === 'loading' ? 'Checking…' : 'Estimate'}
                </button>
            </form>
            <FieldError id="ship-zip-error" message={error} />

            <div role="status" aria-live="polite">
                {state === 'done' && result && (
                    <>
                        <ul className="ship-estimate__list">
                            {result.options.map((o) => (
                                <li key={o.service} className="ship-estimate__option">
                                    <span>{o.service}</span>
                                    <strong>{formatPrice(o.price)}</strong>
                                </li>
                            ))}
                        </ul>
                        <p className="admin-form__hint">
                            USPS retail prices from {result.from}
                            {result.usedDefaultBox ? ', using a typical box size' : ''}. Estimates only: we'll confirm the
                            final cost, and it's often a little less. Or ask about local pickup.
                        </p>
                    </>
                )}
            </div>
        </section>
    )
}

export default ShippingEstimate
