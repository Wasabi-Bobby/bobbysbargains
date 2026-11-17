import { buildChips } from '../lib/filters'
import { XIcon } from './icons'

function ActiveFilters({ filters, onChange, onClearAll }) {
    const chips = buildChips(filters)

    return (
        <div className="active-filters">
            {chips.length === 0 && (
                <span className="active-filters__hint">
                    Showing everything. Use the filters to narrow it down.
                </span>
            )}

            {chips.map((chip) => (
                <button
                    key={chip.key}
                    type="button"
                    className="chip chip--removable"
                    aria-label={`Remove filter: ${chip.label}`}
                    onClick={() => onChange(chip.reset)}
                >
                    {chip.label}
                    <XIcon />
                </button>
            ))}

            {chips.length > 1 && (
                <button type="button" className="active-filters__clear" onClick={onClearAll}>
                    Clear all
                </button>
            )}
        </div>
    )
}

export default ActiveFilters
