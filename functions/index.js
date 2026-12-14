/**
 * Server code for Bobby's Bargains (Firebase Cloud Functions).
 * Deploy with:  firebase deploy --only functions
 */
import { setGlobalOptions } from 'firebase-functions/v2'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { defineSecret, defineString } from 'firebase-functions/params'
import nodemailer from 'nodemailer'

// USPS shipping estimates for item pages (see shipping.js)
export { quoteShipping } from './shipping.js'

// Caps how many copies can run at once, so a flood of messages can't run up the bill.
// If your Firestore database isn't in a US multi-region, set `region` to match it.
setGlobalOptions({ maxInstances: 3 })

// Stored in Google Secret Manager, never in code:  firebase functions:secrets:set GMAIL_APP_PASSWORD
const gmailAppPassword = defineSecret('GMAIL_APP_PASSWORD')

// Asked for the first time you deploy, then saved in functions/.env.<project> (gitignored)
const gmailUser = defineString('GMAIL_USER', {
    description: 'Gmail address that sends the alert emails',
})
const notifyTo = defineString('NOTIFY_TO', {
    description: 'Who gets alerts for new messages (comma-separated for more than one)',
})
const siteUrl = defineString('SITE_URL', {
    default: 'https://bobbysbargain.com',
    description: 'Your site address, used for links in the email',
})

/** Same strict email format the site and database rules use */
const SAFE_EMAIL = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/

/** Keeps visitor-typed text from breaking email headers */
const oneLine = (value, max = 120) => String(value ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max)

/** Emails the owners whenever someone sends a question or a Contact-page message */
export const emailOnNewInquiry = onDocumentCreated(
    { document: 'inquiries/{inquiryId}', secrets: [gmailAppPassword] },
    async (event) => {
        const q = event.data?.data()
        if (!q) return

        const about = q.itemTitle ? `"${oneLine(q.itemTitle, 80)}"` : 'a general question'
        const lines = [
            `New message from ${oneLine(q.name, 80)} about ${about}.`,
            '',
            String(q.message ?? '').slice(0, 2000),
            '',
            `Email: ${oneLine(q.email)}`,
            q.phone ? `Phone: ${oneLine(q.phone, 30)}` : null,
            q.zip ? `ZIP: ${oneLine(q.zip, 10)}` : null,
            '',
            q.itemId ? `Item: ${siteUrl.value()}/item/${q.itemId}` : null,
            `All messages: ${siteUrl.value()}/admin/inquiries`,
            '',
            'Hit Reply to answer them directly.',
        ].filter((line) => line !== null)

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: gmailUser.value(), pass: gmailAppPassword.value() },
        })

        await transporter.sendMail({
            from: `"Bobby's Bargains" <${gmailUser.value()}>`,
            to: notifyTo.value(),
            // Only a plain, checked address goes in a header; anything odd is left out
            ...(SAFE_EMAIL.test(String(q.email ?? '')) ? { replyTo: q.email } : {}),
            subject: oneLine(`New message about ${about} from ${oneLine(q.name, 60)}`, 150),
            text: lines.join('\n'),
        })
    }
)
