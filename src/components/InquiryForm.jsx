import { useState } from 'react'
import { sendInquiry } from '../lib/inquiriesApi'

const EMPTY = { name: '', email: '', phone: '', zip: '', website: '' }

/**
 * Question form, saved to Firestore and shown to admins under Messages.
 * With an item: "Ask about this item". Without one (Contact page): a general message.
 */
function InquiryForm({ item = null }) {
    const [fields, setFields] = useState(EMPTY)
    const [message, setMessage] = useState(item ? `Hi! Is the "${item.title}" still available?` : '')
    const [state, setState] = useState('idle') // 'idle' | 'sending' | 'sent' | 'error'
    const [errorText, setErrorText] = useState('')

    const setField = (key) => (e) => setFields((prev) => ({ ...prev, [key]: e.target.value }))

    async function handleSubmit(e) {
        e.preventDefault()
        if (state === 'sending') return

        // Honeypot: real people never see or fill the "website" field; bots usually do
        if (fields.website) {
            setState('sent')
            return
        }

        setState('sending')
        try {
            await sendInquiry({ item, ...fields, message })
            setState('sent')
        } catch (err) {
            const tooSoon = err.code === 'permission-denied'
            setErrorText(
                tooSoon
                    ? 'Please wait a minute before sending another message, and check every field is filled in correctly.'
                    : `Couldn't send your message: ${err.message}. Please try again.`
            )
            setState('error')
        }
    }

    if (state === 'sent') {
        return (
            <section className="inquiry-form inquiry-form--sent" aria-labelledby="inquiry-heading">
                <h2 id="inquiry-heading" className="inquiry-form__title">Thanks, {fields.name.trim() || 'we got it'}!</h2>
                <p>Your message is on its way. We'll reply to <strong>{fields.email}</strong>.</p>
                <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => { setFields(EMPTY); setState('idle') }}
                >
                    Send another question
                </button>
            </section>
        )
    }

    return (
        <section className="inquiry-form" aria-labelledby="inquiry-heading">
            <h2 id="inquiry-heading" className="inquiry-form__title">{item ? 'Ask about this item' : 'Send us a message'}</h2>
            <p className="inquiry-form__intro">
                {item
                    ? `Questions about condition, measurements or ${item.pickupOnly ? 'pickup' : 'shipping to you'}? Send us a note.`
                    : "Questions, shipping quotes, or something you're hoping we'll find? We'll reply by email."}
            </p>

            <form onSubmit={handleSubmit} className="inquiry-form__fields">
                <div className="inquiry-form__row">
                    <div className="admin-form__field">
                        <label htmlFor="inq-name" className="admin-form__label">Name</label>
                        <input id="inq-name" className="control" required maxLength={80} autoComplete="name"
                            value={fields.name} onChange={setField('name')} />
                    </div>
                    <div className="admin-form__field">
                        <label htmlFor="inq-email" className="admin-form__label">Email</label>
                        <input id="inq-email" className="control" type="email" required maxLength={120} autoComplete="email"
                            value={fields.email} onChange={setField('email')} />
                    </div>
                </div>

                <div className="inquiry-form__row">
                    <div className="admin-form__field">
                        <label htmlFor="inq-phone" className="admin-form__label">Phone, optional</label>
                        <input id="inq-phone" className="control" type="tel" maxLength={30} autoComplete="tel"
                            value={fields.phone} onChange={setField('phone')} />
                    </div>
                    {!item?.pickupOnly && (
                        <div className="admin-form__field">
                            <label htmlFor="inq-zip" className="admin-form__label">
                                {item ? 'ZIP code, for a shipping quote' : 'ZIP code, optional'}
                            </label>
                            <input id="inq-zip" className="control" inputMode="numeric" maxLength={10} autoComplete="postal-code"
                                value={fields.zip} onChange={setField('zip')} />
                        </div>
                    )}
                </div>

                <div className="admin-form__field">
                    <label htmlFor="inq-message" className="admin-form__label">Message</label>
                    <textarea id="inq-message" className="control admin-form__textarea" rows={4} required maxLength={2000}
                        value={message} onChange={(e) => setMessage(e.target.value)} />
                </div>

                {/* Honeypot: hidden from people and screen readers */}
                <div className="inquiry-form__hp" aria-hidden="true">
                    <label htmlFor="inq-website">Website</label>
                    <input id="inq-website" tabIndex={-1} autoComplete="off" value={fields.website} onChange={setField('website')} />
                </div>

                <div role="status" aria-live="polite">
                    {state === 'error' && <p className="admin-form__message admin-form__message--error">{errorText}</p>}
                </div>

                <button type="submit" className="btn btn--primary btn--block" disabled={state === 'sending'}>
                    {state === 'sending' ? 'Sending…' : 'Send message'}
                </button>
            </form>
        </section>
    )
}

export default InquiryForm
