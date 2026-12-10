Optional Self-Hosted Fonts Folder
==================================

By default, index.html loads Sora, Inter, and JetBrains Mono from Google Fonts
with font-display: swap and system font fallbacks.

To remove the Google Fonts external request completely:
1. Download the WOFF2 files for Sora (600, 700), Inter (400, 500, 600), and
   JetBrains Mono (400, 500) into this folder (assets/fonts/).
2. Remove the Google Fonts <link> tags from index.html.
3. Uncomment and adapt the @font-face rules documented at the top of css/style.css.
