/**
 * Small count bubble, e.g. on the Admin link. Screen readers hear "3 new messages".
 * noun: what's being counted, singular (default "new message").
 */
function MessageBadge({ count, noun = 'new message' }) {
    if (!count) return null
    return (
        <span className="msg-badge">
            {count > 98 ? '99+' : count}
            <span className="visually-hidden"> {noun}{count === 1 ? '' : 's'}</span>
        </span>
    )
}

export default MessageBadge
