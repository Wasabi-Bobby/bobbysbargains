import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminGate from '../components/AdminGate'
import AdminNav from '../components/AdminNav'
import useInquiries from '../hooks/useInquiries'
import { deleteInquiry, setInquiryStatus } from '../lib/inquiriesApi'
import { formatDate } from '../lib/itemStatus'

function replyLink(q) {
    const subject = `Re: ${q.itemTitle ?? "your question for Bobby's Bargains"}`
    return `mailto:${q.email}?subject=${encodeURIComponent(subject)}`
}

function Inbox() {
    const { inquiries, loading, error } = useInquiries()
    const [filter, setFilter] = useState('new')
    const [busyId, setBusyId] = useState(null)
    const [actionError, setActionError] = useState('')

    const newCount = inquiries.filter((q) => q.status === 'new').length
    const shown = filter === 'new' ? inquiries.filter((q) => q.status === 'new') : inquiries

    const [confirmId, setConfirmId] = useState(null)

    async function remove(q) {
        setBusyId(q.id)
        setActionError('')
        try {
            await deleteInquiry(q.id)
        } catch (err) {
            setActionError(`Couldn't delete: ${err.message}`)
        } finally {
            setBusyId(null)
            setConfirmId(null)
        }
    }

    async function toggle(q) {
        setBusyId(q.id)
        setActionError('')
        try {
            await setInquiryStatus(q.id, q.status === 'new' ? 'replied' : 'new')
        } catch (err) {
            setActionError(`Couldn't update: ${err.message}`)
        } finally {
            setBusyId(null)
        }
    }

    return (
        <main id="main-content" className="admin">
            <AdminNav />
            <header className="admin__header">
                <h1 className="admin__title">Messages</h1>
            </header>

            <div className="manage-toolbar__filters" role="group" aria-label="Show">
                <button type="button" className="chip" aria-pressed={filter === 'new'} onClick={() => setFilter('new')}>
                    New ({newCount})
                </button>
                <button type="button" className="chip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
                    All
                </button>
            </div>

            <div className="admin-form__status" role="status" aria-live="polite">
                {actionError && <p className="admin-form__message admin-form__message--error">{actionError}</p>}
            </div>

            {error && <p className="admin-form__message admin-form__message--error">Couldn't load messages: {error.message}</p>}

            {loading ? (
                <p className="admin-form__hint">Loading messages…</p>
            ) : shown.length === 0 ? (
                <p className="admin-form__hint">{filter === 'new' ? 'No new messages.' : 'No messages yet.'}</p>
            ) : (
                <ul className="inquiry-list">
                    {shown.map((q) => (
                        <li key={q.id} className={`inquiry${q.status === 'new' ? ' inquiry--new' : ''}`}>
                            <div className="inquiry__head">
                                <h2 className="inquiry__name">{q.name}</h2>
                                <span className={`status-pill status-pill--${q.status === 'new' ? 'new' : 'sold'}`}>
                                    {q.status === 'new' ? 'New' : 'Replied'}
                                </span>
                                <span className="inquiry__date">{formatDate(q.createdAt, { withTime: true })}</span>
                            </div>

                            <p className="inquiry__about">
                                {q.itemId
                                    ? <>About <Link to={`/item/${q.itemId}`}>{q.itemTitle}</Link></>
                                    : 'General message from the Contact page'}
                            </p>

                            <p className="inquiry__message">{q.message}</p>

                            <dl className="inquiry__contact">
                                <div><dt>Email</dt><dd><a href={replyLink(q)}>{q.email}</a></dd></div>
                                {q.phone && <div><dt>Phone</dt><dd><a href={`tel:${q.phone}`}>{q.phone}</a></dd></div>}
                                {q.zip && <div><dt>ZIP</dt><dd>{q.zip}</dd></div>}
                            </dl>

                            <div className="inquiry__actions">
                                {confirmId === q.id ? (
                                    <>
                                        <span className="manage-item__confirm">Delete this message and their contact details?</span>
                                        <button type="button" className="btn btn--danger" disabled={busyId === q.id} onClick={() => remove(q)}>
                                            {busyId === q.id ? 'Deleting…' : 'Delete'}
                                        </button>
                                        <button type="button" className="btn btn--outline" onClick={() => setConfirmId(null)}>Cancel</button>
                                    </>
                                ) : (
                                    <>
                                        <a href={replyLink(q)} className="btn btn--primary">Reply by email</a>
                                        <button type="button" className="btn btn--outline" disabled={busyId === q.id} onClick={() => toggle(q)}>
                                            {q.status === 'new' ? 'Mark replied' : 'Mark as new'}
                                        </button>
                                        <button type="button" className="btn btn--text-danger" onClick={() => setConfirmId(q.id)}
                                            aria-label={`Delete message from ${q.name}`}>
                                            Delete
                                        </button>
                                    </>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    )
}

function AdminInquiries() {
    return (
        <AdminGate>
            <Inbox />
        </AdminGate>
    )
}

export default AdminInquiries
