/**
 * The red "what to fix" line under a form field. Give the field
 * aria-invalid and aria-describedby={id} so screen readers read it too.
 */
function FieldError({ id, message }) {
    if (!message) return null
    return <p id={id} className="field-error">{message}</p>
}

export default FieldError
