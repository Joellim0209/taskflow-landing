# TaskFlow Landing Page — Implementation Plan

## 1. Files to Create

| File | Purpose |
| --- | --- |
| `index.html` | Semantic HTML5 document containing the sticky navbar, Home hero, 6-card Features grid, Contact form + company email, and minimal footer. |
| `styles.css` | Plain CSS only (no Bootstrap, Tailwind, or any CSS framework; zero build step for GitHub Pages). Uses CSS Grid, Flexbox, and `min-width` media queries with mobile-first base styles for a `375px` phone. |
| `script.js` | Vanilla JavaScript for the mobile navigation drawer toggle and client-side contact form validation/submission feedback. |

## 2. Page Structure & Section Order

1. **Header / Sticky Nav (`<header>`)**: `position: sticky; top: 0` bar with `TaskFlow` brand link, hamburger toggle button (mobile), and `<nav>` links to `#home`, `#features`, and `#contact`.
2. **Home Hero (`<section id="home">`)**: Centered/constrained hero block with `TaskFlow` heading, one-line pitch for small teams & freelancers, and a primary CTA button (`Get Started` / `Try TaskFlow` scrolling to `#contact`).
3. **Features (`<section id="features">`)**: Section heading + 6 feature cards in a CSS Grid (`Quick Task Capture`, `Team & Client Boards`, `Due Dates & Reminders`, `Progress Tracking`, `Lightweight Collaboration`, `Fast & Distraction-Free`). Each card has an inline SVG icon, title, and short description.
4. **Contact (`<section id="contact">`)**: Section heading, visible company email (`hello@taskflow.app` via `mailto:`), and a `<form>` with `name`, `email`, `message` inputs, submit button, and an accessible live-region status message.
5. **Footer (`<footer>`)**: Compact single-line copyright notice.

## 3. CSS Approach for Responsive Layout

- **Zero frameworks / zero build step**: Pure CSS only using CSS Grid and Flexbox with `min-width` media queries—no Bootstrap, Tailwind, or other CSS frameworks, keeping deployment 100% static for GitHub Pages.
- **Mobile-first base (`375px` phone first)**: All base styles target a `375px` viewport with no media queries—single-column layout, `16px` base font size, `1rem` (`16px`) horizontal container padding, `max-width: 1120px` centered container, and `box-sizing: border-box` to prevent horizontal overflow at `375px`.
- **Fluid typography & spacing**: CSS custom properties for colors, radii, and spacing; `clamp()` for the hero heading so it scales cleanly from `375px` up to desktop.
- **Scale up with `min-width` media queries**:
  - Features grid (CSS Grid): base `grid-template-columns: 1fr` (`375px` mobile), `repeat(2, 1fr)` at `@media (min-width: 640px)`, and `repeat(3, 1fr)` at `@media (min-width: 960px)`.
  - Contact section (CSS Grid / Flexbox): base stacked single column (`375px` mobile), 2-column split (info/email + form) at `@media (min-width: 768px)`.
- **Sticky nav anchor offset**: `scroll-behavior: smooth` on `html` and `scroll-margin-top` on `section[id]` so anchored sections are not hidden behind the sticky header.

## 4. Mobile Navigation Behavior

- **At `< 768px` (including `375px`)**: Nav links are collapsed into a vertical dropdown panel below the header bar; a `44x44px` hamburger button (`aria-expanded="false"`, `aria-controls="nav-menu"`) toggles an `.is-open` class via `script.js`.
- **Auto-close**: Clicking any nav link (`#home`, `#features`, `#contact`), pressing `Escape`, or resizing above `768px` closes the mobile menu and resets `aria-expanded`.
- **At `>= 768px`**: Hamburger button is hidden (`display: none`) and nav links render inline in a horizontal flex row.

## 5. Build Order

1. **`index.html`**: Write semantic markup for all sections, inline SVG icons, and form attributes (`required`, `type="email"`).
2. **`styles.css`**: Implement design tokens, reset, `375px` mobile-first layout, sticky nav + mobile menu styles, 6-card grid, contact form, and `640px` / `768px` / `960px` breakpoints.
3. **`script.js`**: Add mobile menu toggle/close handlers and contact form validation + inline confirmation state.
4. **Verification**: Open `index.html` in a browser (and `375px` viewport) to verify zero horizontal scroll, sticky nav behavior, mobile menu toggle, section anchor scrolling, and form feedback.
