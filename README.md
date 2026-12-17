# Kevin & Eldin — Wedding Invitation Website

Static, mobile-first wedding invitation website built according to the **Kevin & Eldin Wedding Invitation Website SRS & UI/UX Blueprint (Version 1.0)**.

## Project Structure

```text
kevin-eldin-wedding/
├── index.html             # Semantic single-page invitation (Sections 01–08 + accessible lightbox)
├── assets/
│   ├── icons/favicon.svg  # K & E monogram favicon (relative path for GitHub Pages)
│   ├── images/            # Place approved couple/venue/gallery photos here
│   └── audio/             # Optional licensed audio file (disabled by default)
├── css/
│   ├── tokens.css         # Design tokens matched to Pinterest pin (pin.it/2gYMkngXK)
│   ├── base.css           # Watercolor blush parchment background, typography, reduced-motion
│   ├── church-portal.css  # Scroll-driven church zoom, 3D double doors, wax seal & lighting
│   ├── layout.css         # Responsive containers, sticky frosted header, breakpoint grids
│   └── components.css     # Frosted parchment cards, gallery/lightbox, countdown, contact & footer
├── js/
│   ├── content.js         # Single source of truth for all editable text, dates, links & settings
│   ├── church-portal.js   # Scroll-scrubbed church zoom, door swing & real-time <canvas> lighting
│   ├── main.js            # Content hydration, IST countdown, .ics/Google Calendar, share, music
│   └── gallery.js         # Responsive gallery grid and keyboard-accessible lightbox
└── README.md
```

## Updating Content (`js/content.js`)

All editable invitation details live in `js/content.js` inside `window.WEDDING_CONTENT`:

1. **Couple & Family Details**: Update `couple.profiles` and `invitationMessage.familiesLine` once parent/family wording is approved.
2. **Event Schedule**: Set `event.startTime24` (e.g. `"11:30"`), `event.endTime24`, `event.displayTime`, and `event.isTimePending = false`. Add any additional reception/pre-wedding events to `eventsList`.
3. **Photos**: Place optimized `.webp`/`.jpg` files in `assets/images/`, set `couple.heroPhoto.src` and populate `gallery.items` with explicit `width`, `height`, and descriptive `alt` text.
4. **Organiser Contacts**: Add verified objects to `contacts` (`{ name, role, phone, whatsapp }`).
5. **Optional Music**: Place an owned/licensed MP3 in `assets/audio/`, then set `music.enabled = true` and `music.src = "./assets/audio/..."`. Never autoplay.
6. **Social Preview Image**: Add `<meta property="og:image" content="..." />` in `index.html` once the social crop is ready.

## Local Preview

Serve the folder locally with any static HTTP server (avoid opening `file://` directly if testing `fetch`-based RSVP endpoints):

```powershell
# Using Python
python -m http.server 8080

# Or using Node.js
npx serve .
```

Then visit `http://localhost:8080` and test both desktop and mobile (`320px` width) viewports.

## GitHub Pages Deployment

1. Confirm all `pending` items in `js/content.js` and `index.html` fallback markup are replaced with owner-approved copy.
2. Commit and push all files to the deployment branch of the `febin-fransis/kevin-eldin` repository.
3. Verify GitHub Pages is configured to serve from the root `/` of the deployment branch.
4. Test the live URL `https://febin-fransis.github.io/kevin-eldin/` across mobile and desktop browsers, including all relative asset paths (`./css/...`, `./js/...`, `./assets/...`), map links, `.ics` download, and RSVP submission.

## Remaining Owner Sign-Off Items (SRS Section 11)

- **Confirmed from Official Invitation Card & Baseline**:
  - Couple: **Kevin & Eldin**
  - Groom's Parents & Residence: **Mr. Saji Kurian & Mrs. Bincy Saji**, Mundakapadam House, Kalathipady, Kottayam
  - Bride's Parents & Residence: **Mr. Alex Joseph & Mrs. Bizily Alex**, Valliyil House, Eraviperoor, Pathanamthitta
  - Scripture: *"The Lord has made everything beautiful in his time" (Eccl:3:11)*
  - Ceremony: **Monday, 25 January 2027 at 11:30 AM (IST)** at **St. Johns Puthenpally, Chingavanam**
  - Reception: **Thereafter at the Church Parish Hall**
  - Best Compliments: **Chelsa**
- **Still Pending Before Production Launch**:
  - **Approved Photographs**: Supply couple, church, and gallery photos in `assets/images/` plus `og:image` social preview crop.
  - **Organiser Contacts**: Approve names and phone/WhatsApp numbers to publish in `js/content.js`.
  - **Optional Audio**: Supply licensed audio in `assets/audio/` if background music is desired.
