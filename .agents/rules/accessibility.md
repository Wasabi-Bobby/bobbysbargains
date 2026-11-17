---
trigger: always_on
---

# Accessibility Standards Rule

All code written or suggested for this workspace MUST comply with WCAG 2.1 AA standards.

## Required Practices

### Semantic HTML & ARIA

- Use semantic elements: `<nav>`, `<main>`, `<header>`, `<footer>`, `<section>`, `<button>`, etc.
- Add `aria-label` or `aria-labelledby` when purpose isn't clear from content
- Use `aria-expanded` on toggleable elements (hamburger menu, dropdowns)
- Mobile menus must use `aria-hidden` when closed

### Keyboard Navigation

- All interactive elements must be keyboard focusable and operable
- Never remove focus outline without providing a visible alternative
- Logical tab order must be maintained

### Images & Icons

- All `<img>` must have a descriptive `alt` attribute
- Decorative images use `alt=""`
- SVG icons used as buttons must have `aria-label`

### Color & Contrast

- Normal text: 4.5:1 contrast ratio minimum
- Large text (18px+): 3:1 contrast ratio minimum
- Never use color alone to convey meaning

### Forms

- Every input must have an associated `<label>`
- Use `aria-required` and `aria-invalid` where appropriate

### Page Structure

- Every page must have exactly one `<h1>`
- Heading hierarchy must not skip levels
- Every page must have `<main id="main-content">`
- First focusable element should be a skip-to-content link
