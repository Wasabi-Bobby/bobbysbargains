/**
 * Input checks shared by every form. The database rules (firestore.rules) repeat the
 * important ones on the server, because anything in the browser can be bypassed.
 */

// Invisible characters that have no place in typed text: control codes, zero-width
// characters and right-to-left overrides (used to disguise text).
// Built from character codes (not typed characters) so the file itself stays plain text.
const INVISIBLE_RANGES = [
    [0x00, 0x08], [0x0b, 0x0c], [0x0e, 0x1f], [0x7f, 0x7f], // control codes (keeps tab and line breaks)
    [0x200b, 0x200f], // zero-width characters and direction marks
    [0x202a, 0x202e], // right-to-left overrides
    [0x2060, 0x2064], [0xfeff, 0xfeff], // more invisible characters
]
const hex = (n) => '\\u' + n.toString(16).padStart(4, '0')
const INVISIBLE = new RegExp('[' + INVISIBLE_RANGES.map(([a, b]) => `${hex(a)}-${hex(b)}`).join('') + ']', 'g')

/** Trims, removes invisible characters, collapses extra spaces, and caps the length */
export function cleanText(value, { max = 200, multiline = false } = {}) {
    let s = String(value ?? '').normalize('NFC').replace(INVISIBLE, '')
    if (multiline) {
        s = s.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n')
    } else {
        s = s.replace(/\s+/g, ' ')
    }
    return s.trim().slice(0, max)
}

/** Dollars: up to 5 digits and 2 decimals ("12", "12.5", "12.50"). Returns NaN if not valid. */
export function parseMoney(value) {
    const s = String(value ?? '').trim().replace(/^\$/, '')
    if (!/^\d{1,5}(\.\d{1,2})?$/.test(s)) return NaN
    return Number(s)
}

/** A positive decimal number up to `max` ("2", "2.5"). Returns NaN if not valid. */
export function parseMeasure(value, max) {
    const s = String(value ?? '').trim()
    if (!/^\d{1,4}(\.\d{1,2})?$/.test(s)) return NaN
    const n = Number(s)
    return n > 0 && n <= max ? n : NaN
}

export function isEmail(value) {
    const s = String(value ?? '')
    // Deliberately strict: no quotes, brackets, comments or other unusual-but-legal forms,
    // which have been used to trick email software into delivering to the wrong place
    return s.length <= 120 && /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(s)
}

/** US phone numbers: 10 digits, or 11 starting with 1, in any common format */
export function isUSPhone(value) {
    const s = String(value ?? '')
    if (!/^[0-9+().\-\s]{7,25}$/.test(s)) return false
    const digits = s.replace(/\D/g, '')
    return digits.length === 10 || (digits.length === 11 && digits[0] === '1')
}

export function isZip(value) {
    return /^\d{5}(-\d{4})?$/.test(String(value ?? ''))
}

/**
 * True for ZIP codes we can't ship to: Alaska, Hawaii, Puerto Rico and other
 * territories, and military APO/FPO addresses. Based on the first three digits.
 */
export function isOutsideContiguousUS(zip) {
    const p = Number(String(zip).slice(0, 3))
    return (
        p < 5 ||                    // not in use
        (p >= 6 && p <= 9) ||       // Puerto Rico, U.S. Virgin Islands
        (p >= 90 && p <= 98) ||     // military (AE)
        p === 340 ||                // military (AA)
        (p >= 962 && p <= 966) ||   // military (AP)
        p === 967 || p === 968 ||   // Hawaii
        p === 969 ||                // Guam and Pacific territories
        p >= 995                    // Alaska
    )
}

/** Counts web links, to stop link-spam in messages */
export function countLinks(text) {
    return (String(text).match(/https?:\/\/|www\./gi) ?? []).length
}
