import { useState } from 'react'

/**
 * One-time setup jobs that are easy to forget. Each stays on the admin Items page
 * until someone taps "Done" (remembered on that phone/computer).
 * To add or remove a reminder, edit this list.
 */
const REMINDERS = [
    {
        id: 'deploy-rules-2026-12-13',
        title: 'Publish the updated database rules',
        why: 'The new input checks and item locations need them.',
        steps: ['firebase deploy --only firestore:rules,storage'],
    },
    {
        id: 'email-alerts',
        title: 'Turn on email alerts for new messages',
        why: 'Right now you only see messages when you open this app.',
        steps: [
            'Gmail account that sends alerts: turn on 2-step verification, then create an App password',
            'cd functions',
            'npm install',
            'cd ..',
            'firebase functions:secrets:set GMAIL_APP_PASSWORD',
            'firebase deploy --only functions',
            'Send yourself a test message from the Contact page',
        ],
    },
    {
        id: 'budget-alert',
        title: 'Set a billing alert',
        why: 'Google Cloud console → Billing → Budgets & alerts, e.g. emails at $5 and $20.',
        steps: [],
    },
]

const storageKey = (id) => `bb:reminder-done:${id}`

function isDone(id) {
    try {
        return localStorage.getItem(storageKey(id)) === '1'
    } catch {
        return false
    }
}

function AdminReminders() {
    const [hidden, setHidden] = useState(() => REMINDERS.filter((r) => isDone(r.id)).map((r) => r.id))
    const open = REMINDERS.filter((r) => !hidden.includes(r.id))

    function markDone(id) {
        try {
            localStorage.setItem(storageKey(id), '1')
        } catch {
            // Storage blocked: it just hides until the page reloads
        }
        setHidden((prev) => [...prev, id])
    }

    if (open.length === 0) return null

    return (
        <section className="reminders" aria-labelledby="reminders-heading">
            <h2 id="reminders-heading" className="reminders__title">Setup still to do ({open.length})</h2>
            <ul className="reminders__list">
                {open.map((r) => (
                    <li key={r.id} className="reminders__item">
                        <div className="reminders__text">
                            <strong>{r.title}</strong>
                            <span className="admin-form__hint">{r.why}</span>
                            {r.steps.length > 0 && (
                                <details className="reminders__steps">
                                    <summary>How</summary>
                                    <ol>
                                        {r.steps.map((step) => (
                                            <li key={step}>
                                                {/^(firebase|npm|cd)\b/.test(step) ? <code>{step}</code> : step}
                                            </li>
                                        ))}
                                    </ol>
                                </details>
                            )}
                        </div>
                        <button type="button" className="btn btn--outline reminders__done" onClick={() => markDone(r.id)}
                            aria-label={`Mark "${r.title}" done`}>
                            Done
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    )
}

export default AdminReminders
