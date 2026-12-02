# Implementation Plan: Interactive TOEIC Tuition Widget & Unified Roboto Font (`005-interactive-tuition-roboto-font`)

## 1. Typography Unification (`Roboto`)
- **`index.html`**: Replace `Fraunces`, `Montserrat`, `Plus Jakarta Sans`, and `JetBrains Mono` Google Fonts import with `Roboto` (`300, 400, 500, 700, 900` regular & italic).
- **`tailwind.config.js`**: Set `fontFamily.sans`, `fontFamily.heading`, `fontFamily.serif`, and `fontFamily.mono` to `["'Roboto'", "sans-serif"]`.
- **`src/index.css`**: Enforce `font-family: 'Roboto', -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;` on `html, body` and preserve `font-variant-numeric: tabular-nums` on `.font-mono` so numeric columns remain aligned in Roboto.
- **Email & Export Templates**: Update inline `font-family` declarations in `LandingPage.jsx`, `MiniPlacementTest.jsx`, `api.js`, and `emailService.js` to prioritize `Roboto`.

## 2. Class Schedule + `#toeic-pricing-widget` Component
- **`src/components/landing/TuitionConsultationSection.jsx`**:
  - Retain `TUITION_PACKAGES` export for `<select>` compatibility in `LandingPage.jsx`.
  - Render the preserved **Lịch Học Các Lớp** card (`Thứ 3 – Thứ 5: 09h00 – 11h00`, `Thứ 4 – Thứ 6: 09h00 – 11h00`, `T7 – CN (Sáng): 09h00 – 11h00`, `T7 – CN (Chiều): 15h00 – 17h00`).
  - Render `#toeic-pricing-widget` (`tpw-wrapper`) matching the exact HTML/CSS/JS specification provided by the user, isolated cleanly from `.landing-page-root` overrides in `src/index.css` and wired to `onSelectCourseForBooking(programName, selectionSummary)`.
- **`src/components/landing/LandingPage.jsx`**:
  - Update section `6B` header copy and `onSelectCourseForBooking` handler to populate both `program` and discount summary in `notes` when scrolling to `#booking`.

## 3. Local Multi-View Verification & Multi-Platform Deployment
- Launch local Vite server (`http://localhost:3000`) and verify **Landing Page**, **Admin Portal**, and **Student Portal** locally via browser inspection and production build preview.
- Deploy to GitHub Pages (`npm run deploy:gh`), Firebase Hosting (`npm run deploy:firebase`), Desktop PC Admin App (`npm run electron:build`), and GitHub `main` (`git push origin main`).
