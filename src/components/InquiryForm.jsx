import { useRef, useState } from 'react'
import { sendInquiry } from '../lib/inquiriesApi'
import FieldError from './FieldError'
import { SHIPPING_AREA, getLocation } from '../lib/config'
import { cleanText, countLinks, isEmail, isOutsideContiguousUS, isUSPhone, isZip } from '../lib/validate'

const EMPTY = { name: '', email: '', phone: '', zip: '', website: '' }
const FIELD_ORDER = ['name', 'email', 'phone', 'zip', 'message']

/** Checks every field; returns { field: 'what to fix' } (empty when all is well) */
function validate(fields, message) {
    const errors = {}
    const name = cleanText(fields.name, { max: 80 })
    if (!name) errors.name = 'Please enter your name.'
    else if (!/\p{L}/u.test(name)) errors.name = 'Your name should include letters.'
    else if (/[<>{}[\]\\]/.test(name)) errors.name = 'Please use only letters, spaces and normal punctuation.'

    const email = fields.email.trim()
    if (!email) errors.email = 'Please enter your email so we can reply.'
    else if (!isEmail(email)) errors.email = 'That email address doesn\'t look right. Example: name@example.com'

    const phone = fields.phone.trim()
    if (phone && !isUSPhone(phone)) errors.phone = 'Enter a 10-digit US phone number, like 813-555-0100, or leave it blank.'

    const zip = fields.zip.trim()
    if (zip && !isZip(zip)) errors.zip = 'Enter a 5-digit ZIP code, like 33602, or leave it blank.'
    else if (zip && isOutsideContiguousUS(zip)) {
        errors.zip = `Sorry, we only ship within ${SHIPPING_AREA}. That rules out Alaska, Hawaii, U.S. territories and APO/FPO addresses. Clear the ZIP to ask about something else.`
    }

    const text = cleanText(message, { max: 2000, multiline: true })
    if (text.length < 2) errors.message = 'Please write a short message.'
    else if (countLinks(text) > 2) errors.message = 'Please include no more than 2 links.'

    return errors
}

/**
 * Question form, saved to Firestore and shown to admins under Messages.
 * With an item: "Ask about this item". Without one (Contact page): a general message.
 */
function InquiryForm({ item = null }) {
    const [fields, setFields] = useState(EMPTY)
    const [message, setMessage] = useState(item ? `Hi! Is the "${item.title}" still available?` : '')
    const [errors, setErrors] = useState({})
    const [state, setState] = useState('idle') // 'idle' | 'sending' | 'sent' | 'error'
    const [errorText, setErrorText] = useState('')
    const formRef = useRef(null)
    const place = getLocation(item?.location)

    const setField = (key) => (e) => {
        setFields((prev) => ({ ...prev, [key]: e.target.value }))
        if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
    }

    // Shared props that connect an input to its error message for screen readers
    const errorProps = (key) => ({
        'aria-invalid': errors[key] ? 'true' : undefined,
        'aria-describedby': errors[key] ? `inq-${key}-error` : undefined,
    })

    async function handleSubmit(e) {
        e.preventDefault()
        if (state === 'sending') return

        // Honeypot: real people never see or fill the "website" field; bots usually do
        if (fields.website) {
            setState('sent')
            return
        }

        const found = validate(fields, message)
        setErrors(found)
        const first = FIELD_ORDER.find((key) => found[key])
        if (first) {
            formRef.current?.querySelector(`#inq-${first}`)?.focus()
            return
        }

        setState('sending')
        try {
            await sendInquiry({
                item,
                name: cleanText(fields.name, { max: 80 }),
                email: fields.email.trim(),
                phone: cleanText(fields.phone, { max: 25 }),
                zip: fields.zip.trim(),
                message: cleanText(message, { max: 2000, multiline: true }),
            })
            setState('sent')
        } catch (err) {
            const tooSoon = err.code === 'permission-denied'
            setErrorText(
                tooSoon
                    ? 'Please wait a minute before sending another message.'
                    : `Couldn't send your message: ${err.message}. Please try again.`
            )
            setState('error')
        }
    }

    if (state === 'sent') {
        return (
            <section className="inquiry-form inquiry-form--sent" aria-labelledby="inquiry-heading">
                <h2 id="inquiry-heading" className="inquiry-form__title">Thanks, {cleanText(fields.name, { max: 80 }) || 'we got it'}!</h2>
                <p>Your message is on its way. We'll reply to <strong>{fields.email.trim()}</strong>.</p>
                <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => { setFields(EMPTY); setErrors({}); setState('idle') }}
                >
                    Send another question
                </button>
            </section>
        )
    }

    const showZip = !item?.pickupOnly

    return (
        <section className="inquiry-form" aria-labelledby="inquiry-heading">
            <h2 id="inquiry-heading" className="inquiry-form__title">{item ? 'Ask about this item' : 'Send us a message'}</h2>
            <p className="inquiry-form__intro">
                {item
                    ? item.pickupOnly
                        ? `Questions about condition, measurements or pickup${place ? ` near ${place.label}` : ''}? Send us a note.`
                        : 'Questions about condition, measurements, shipping or local pickup? Send us a note.'
                    : "Questions, shipping quotes, or something you're hoping we'll find? We'll reply by email."}
            </p>

            <form ref={formRef} onSubmit={handleSubmit} className="inquiry-form__fields" noValidate>
                <div className="inquiry-form__row">
                    <div className="admin-form__field">
                        <label htmlFor="inq-name" className="admin-form__label">Name</label>
                        <input id="inq-name" className="control" required maxLength={80} autoComplete="name"
                            value={fields.name} onChange={setField('name')} {...errorProps('name')} />
                        <FieldError id="inq-name-error" message={errors.name} />
                    </div>
                    <div className="admin-form__field">
                        <label htmlFor="inq-email" className="admin-form__label">Email</label>
                        <input id="inq-email" className="control" type="email" required maxLength={120} autoComplete="email"
                            inputMode="email" autoCapitalize="none" spellCheck={false}
                            value={fields.email} onChange={setField('email')} {...errorProps('email')} />
                        <FieldError id="inq-email-error" message={errors.email} />
                    </div>
                </div>

                <div className="inquiry-form__row">
                    <div className="admin-form__field">
                        <label htmlFor="inq-phone" className="admin-form__label">Phone, optional</label>
                        <input id="inq-phone" className="control" type="tel" maxLength={25} autoComplete="tel"
                            inputMode="tel" value={fields.phone} onChange={setField('phone')} {...errorProps('phone')} />
                        <FieldError id="inq-phone-error" message={errors.phone} />
                    </div>
                    {showZip && (
                        <div className="admin-form__field">
                            <label htmlFor="inq-zip" className="admin-form__label">
                                {item ? 'ZIP code, for a shipping quote' : 'ZIP code, optional'}
                            </label>
                            <input id="inq-zip" className="control" inputMode="numeric" maxLength={10} autoComplete="postal-code"
                                pattern="\d{5}(-\d{4})?" value={fields.zip}
                                onChange={(e) => setField('zip')({ target: { value: e.target.value.replace(/[^\d-]/g, '') } })}
                                {...errorProps('zip')} />
                            <FieldError id="inq-zip-error" message={errors.zip} />
                        </div>
                    )}
                </div>
                {showZip && (
                    <p className="admin-form__hint">We ship within {SHIPPING_AREA} only.</p>
                )}

                <div className="admin-form__field">
                    <label htmlFor="inq-message" className="admin-form__label">Message</label>
                    <textarea id="inq-message" className="control admin-form__textarea" rows={4} required maxLength={2000}
                        value={message}
                        onChange={(e) => { setMessage(e.target.value); if (errors.message) setErrors((p) => ({ ...p, message: undefined })) }}
                        {...errorProps('message')} />
                    <FieldError id="inq-message-error" message={errors.message} />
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
