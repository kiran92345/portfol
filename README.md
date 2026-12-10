# Editorial Dark & Orange Freelance Portfolio

A single-page, zero-dependency freelance portfolio website built with **HTML5, CSS3, and Vanilla JavaScript (ES2020+ IIFEs)**. Redesigned around an **Obsidian Matte & Ember Orange** visual system with a split 2-column hero, WCAG 2.2 AA accessibility, mobile-first responsiveness (`320px`–`2560px`), and an honest local-preview **Edit Mode**.

---

## 5-Minute Quick Customisation

1. **Edit `js/config.js`**
   - Update `brand.logoText`, `brand.greeting`, `brand.name`, `brand.initials`, `brand.title`, and `brand.rotatingTitles`.
   - Replace placeholder contact values in `socials` (`email`, `whatsappNumber`, `linkedin`, `github`, `instagram`).
   - Update `seo.title`, `seo.description`, and `seo.url` (also update `canonical`, Open Graph tags, and JSON-LD `Person` schema in `index.html`, plus `robots.txt` and `sitemap.xml`).
2. **Replace Your Portrait**
   - Drop a square or studio photo (recommended `480×480` or `800×800`, WebP, PNG, or JPG) into `assets/images/portrait.jpg`.
   - Update `profile.image` in `js/config.js` to `'assets/images/portrait.jpg'` and adjust `profile.imageAlt`. (The hero frame applies a cohesive grayscale editorial filter automatically.)
3. **Add Your CV / Resume PDF**
   - Place your real PDF resume at `assets/resume/resume.pdf` (or update `resume.path` and `resume.downloadName` in `js/config.js`).
   - Until a file is placed there, clicking **Download CV** safely shows an instructional toast instead of a broken 404 download.
4. **Replace Sample Projects (`js/projects.js`)**
   - All 12 starter projects carry `isSample: true` and fictional names.
   - Replace them with real case studies, set `isSample: false`, and point `image` to real thumbnails in `assets/images/` (leaving `image: ''` renders a category-specific inline SVG).
   - For Video Editing projects, add your `.mp4`/`.webm` path to `videoSrc`.

---

## Using Edit Mode (`?edit=1` or `Ctrl+Shift+E`)

Edit Mode lets you preview changes visually in the browser:

- Open `index.html?edit=1` or press **`Ctrl+Shift+E`** (`Cmd+Shift+E` on macOS).
- Update your name, title, intro, portrait image, resume PDF, and project titles/descriptions/thumbnails.
- Uploaded images are validated (PNG/JPG/WebP/SVG, max 5 MB), downscaled via `<canvas>`, and stored locally in **IndexedDB** (`js/storage.js`).
- **Important:** Changes in Edit Mode are saved **only in your current browser**. To publish permanently:
  1. Click **Export config.js** and **Export projects.js** to download updated files.
  2. Replace `js/config.js` and `js/projects.js` in your project folder.
  3. Copy your real portrait, resume PDF, and project images into `assets/`.

---

## Connecting a Real Contact Form Backend

By default, the contact form validates all fields on the client and opens a prefilled `mailto:` draft. To submit messages directly without opening a mail client:

- **Formspree:** Create a form endpoint and replace the `window.location.href = 'mailto:...'` block inside `js/main.js` (`initContact`) with a `fetch('https://formspree.io/f/YOUR_ID', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })`.
- **Netlify Forms:** Add `data-netlify="true"` and `name="contact"` to `<form id="contact-form">` in `index.html` when deploying on Netlify.

---

## Optional: Self-Hosting Fonts (Zero External Requests)

1. Download WOFF2 font files for **Sora** (`600`, `700`), **Inter** (`400`, `500`, `600`), and **JetBrains Mono** (`400`, `500`) into `assets/fonts/`.
2. Remove the Google Fonts `<link>` tags from `index.html`.
3. Uncomment and point the `@font-face` blocks at the top of `css/style.css` to `../assets/fonts/*.woff2`.

---

## Publishing Your Site

Because there is no build step, you can deploy the folder as-is:

- **GitHub Pages:** Push this folder to a GitHub repository, open **Settings → Pages**, and deploy from the `main` branch root (`/`).
- **Netlify Drag & Drop:** Go to [app.netlify.com/drop](https://app.netlify.com/drop) and drag the portfolio folder onto the page.
- **Cloudflare Pages:** Connect your Git repository with no build command and output directory `/`.
- **Custom Domain:** Add your domain in your host's **Custom Domains** settings, point your DNS `A` / `CNAME` records as instructed by the host, enable HTTPS, and update `seo.url`, `robots.txt`, and `sitemap.xml` to match your domain.
