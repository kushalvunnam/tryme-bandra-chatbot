# Workspace Rules & Guidelines - Tryme Bandra Grocery Chatbot

This project integrates a simulated WhatsApp customer grocery shopping chatbot interface alongside an administrative dashboard. Follow these project specifications for any future edits or additions:

## 1. Technology & Script Guidelines
- **Vanilla CSS & HTML**: Avoid TailwindCSS or other utility frameworks unless explicitly requested. Style elements directly using custom HSL properties defined in `style.css`.
- **Zero Inline Event Handlers**: Do not use `onclick`, `onchange`, `onload` or other inline handlers in HTML code or dynamic JS template strings. Handlers must be dynamically bound via `addEventListener` or event delegation in `app.js`.
- **No `javascript:void(0)` URL References**: Replaced all `href="javascript:void(0)"` placeholders with clean `#` targets, handling the navigation logic in code via `e.preventDefault()`.
- **Browser Caching**: Use query parameters (e.g. `?v=1.2`) on resource links (`style.css?v=1.2`, `app.js?v=1.2`) to force browser cache reload.

## 2. Layout & Styling Standards
- **Fixed Sizing Dimensions**: The application layout must remain locked to a minimum width of `1280px` (desktop-first side-by-side view) to prevent mobile-wrapping deformation, preserving side-by-side coordination of the phone mockup and the admin console.
- **Glassmorphism Theme**: Utilize `backdrop-filter: blur(16px)` on metrics blocks and modal frames. Curated color palette uses green chimes (`#2e7d32` / `hsl(142, 72%, 29%)`) and dark-slate background (`hsl(222, 47%, 11%)`).

## 3. Performance & Index Search Targets
- **Instant Lookup Index**: The prefix matching index inside `catalog.js` maps 10,000+ grocery SKUs. Query lookups must return search result items in under `5ms` (target: `< 0.5ms` for single keywords). Always trigger `window.TrymeCatalog.buildIndex()` after catalog CRUD operations.

## 4. Run/Serve Command
- Run locally via Node.js: `npm run dev` or `node server.js` (runs on port 8000).
- Run locally via Python: `python -m http.server 8000`.
