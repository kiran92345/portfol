/* ==========================================================================
   js/projects.js — Sample Project Portfolio Data (12+ Fictional Concepts)
   ==========================================================================
   Every item below is marked `isSample: true` and uses fictional brand names.
   Replace entries with real case studies and set `image` to a real file
   path (e.g. 'assets/images/my-project.jpg') when ready to publish.
   Leaving `image` empty renders a unique category-specific inline SVG preview.
   ========================================================================== */

(function (app) {
  'use strict';

  /**
   * Sample Concept projects across all disciplines.
   * Filter keys: 'web' | 'brochure' | 'video' | 'photo' | 'poster'
   */
  app.projects = [
    {
      id: 'aurora-analytics-dashboard',
      title: 'Aurora Analytics Dashboard',
      category: 'Web Development',
      filterKey: 'web',
      shortDescription: 'Real-time telemetry interface built with modular Vanilla JS and sub-100ms view transitions.',
      longDescription:
        'Sample concept exploring a dark-mode observability console for distributed cloud teams. Designed with keyboard-first command navigation, crisp tabular numerals, and zero external charting bloat.',
      image: '',
      role: 'Lead UI Engineer & Frontend Architect',
      outcomes: [
        'Sample metric: 99 Lighthouse Performance target architecture',
        'Zero-dependency SVG sparklines and responsive 12-column bento grid',
        'Full WCAG 2.2 AA keyboard navigation and high-contrast token palette'
      ],
      tags: ['Web App', 'Design System', 'Performance'],
      tools: ['HTML5', 'CSS Grid', 'Vanilla JS', 'SVG'],
      year: '2026',
      link: '#contact',
      videoSrc: '',
      isSample: true
    },
    {
      id: 'solaris-fintech-uiux',
      title: 'Solaris Treasury UI/UX System',
      category: 'Website UI/UX Design',
      filterKey: 'web',
      shortDescription: 'Multi-currency treasury web platform redesign focused on clarity, trust, and rapid approvals.',
      longDescription:
        'Sample UI/UX concept crafted to simplify complex cross-border payment approvals. Includes interactive prototypes, tokenized dark/light contrast rules, and streamlined onboarding flows.',
      image: '',
      role: 'Product & UI/UX Designer',
      outcomes: [
        'Sample deliverable: 42-component Figma token library & interactive prototype',
        'Reduced simulated transfer steps from 6 screens to 2 focused drawers',
        'Unified responsive layout grid from 320px mobile to 1440px desktop'
      ],
      tags: ['UI/UX Design', 'Wireframes', 'Design Tokens'],
      tools: ['Figma', 'CSS Variables', 'Prototyping'],
      year: '2026',
      link: '#contact',
      videoSrc: '',
      isSample: true
    },
    {
      id: 'kinetix-studio-platform',
      title: 'Kinetix Architecture Showcase',
      category: 'Web Development',
      filterKey: 'web',
      shortDescription: 'Editorial portfolio website with scroll-choreographed galleries and fluid clamp typography.',
      longDescription:
        'Sample web concept for a contemporary architecture practice. Built around generous negative space, smooth CSS scroll-timeline reveals, and accessible image zoom inspection.',
      image: '',
      role: 'Creative Developer',
      outcomes: [
        'Sample target: < 1.4s Largest Contentful Paint on 4G throttling',
        'Custom accessible lightbox with focus trapping and touch swipe',
        'Reduced-motion safe transitions throughout every gallery view'
      ],
      tags: ['Editorial Web', 'Motion', 'Accessibility'],
      tools: ['HTML5', 'CSS3', 'ES2022 JS'],
      year: '2025',
      link: '#contact',
      videoSrc: '',
      isSample: true
    },
    {
      id: 'lumen-coffee-brochure',
      title: 'Lumen Coffee Roasters Brochure',
      category: 'Brochure Design',
      filterKey: 'brochure',
      shortDescription: '16-page tri-fold & wholesale lookbook with Swiss typographic grids and tactile print specs.',
      longDescription:
        'Sample print and digital PDF brochure concept for a specialty coffee roastery. Features origin tasting matrices, spot-varnish cover geometry, and CMYK-ready bleed tolerances.',
      image: '',
      role: 'Editorial & Print Designer',
      outcomes: [
        'Sample print spec: 300 DPI CMYK + Pantone spot accent separation',
        'Modular 6-column Swiss grid across tasting notes and brew guides',
        'Exported dual editions for offset press and interactive web PDF'
      ],
      tags: ['Print Layout', 'Editorial Grid', 'Branding'],
      tools: ['InDesign', 'Illustrator', 'Typography'],
      year: '2026',
      link: '#contact',
      videoSrc: '',
      isSample: true
    },
    {
      id: 'veridian-summit-prospectus',
      title: 'Veridian CleanTech Prospectus',
      category: 'Brochure Design',
      filterKey: 'brochure',
      shortDescription: 'Executive corporate capability brochure combining clean data infographics with minimalist spreads.',
      longDescription:
        'Sample annual impact brochure designed for clean-energy stakeholders. Balances dense technical metrics with breathing room, crisp vector diagrams, and scannable executive summaries.',
      image: '',
      role: 'Publication Designer',
      outcomes: [
        'Sample deliverable: 24-page interactive & print-ready A4 spread system',
        'Custom vector charts aligned to strict corporate colour hierarchy',
        'Accessible PDF bookmarking and tagged reading order'
      ],
      tags: ['Corporate Print', 'Infographics', 'Lookbook'],
      tools: ['InDesign', 'Vector Art', 'Acrobat'],
      year: '2025',
      link: '#contact',
      videoSrc: '',
      isSample: true
    },
    {
      id: 'pulse-product-launch-reel',
      title: 'Pulse Audio Launch Film',
      category: 'Video Editing',
      filterKey: 'video',
      shortDescription: '45-second kinetic product reveal with beat-synced cuts, sound design, and crisp motion titles.',
      longDescription:
        'Sample commercial video edit concept showcasing sleek consumer hardware. Built around rhythmic percussion cuts, clean lower-thirds, and high-contrast teal/magenta colour grading.',
      image: '',
      role: 'Video Editor & Motion Designer',
      outcomes: [
        'Sample format suite: 16:9 hero cut, 9:16 vertical reel, and 1:1 social teaser',
        'Burned-in and SRT accessible caption tracks delivered',
        'Consistent LUT grading across studio macro and lifestyle clips'
      ],
      tags: ['Commercial Cut', 'Sound Sync', 'Motion Type'],
      tools: ['Premiere Pro', 'After Effects', 'DaVinci Resolve'],
      year: '2026',
      link: '#contact',
      // Replace with a real MP4/WebM path when available, e.g. 'assets/video/pulse-reel.mp4'
      videoSrc: '',
      isSample: true
    },
    {
      id: 'drift-documentary-trailer',
      title: 'Drift Horizon Mini-Doc Trailer',
      category: 'Video Editing',
      filterKey: 'video',
      shortDescription: 'Narrative documentary trailer featuring atmospheric pacing, dialogue cleanup, and filmic LUTs.',
      longDescription:
        'Sample storytelling edit focused on coastal architecture and craft. Integrates multi-cam interview syncing, ambient foley layering, and restrained kinetic chapter cards.',
      image: '',
      role: 'Lead Editor & Colourist',
      outcomes: [
        'Sample workflow: Proxy-edited 4K timeline mastered to Rec.709',
        'Broadcast-safe loudness normalization (-14 LUFS web master)',
        'Custom animated title sequence matching editorial typography'
      ],
      tags: ['Storytelling', 'Colour Grading', 'Audio Mix'],
      tools: ['DaVinci Resolve', 'Audition', 'After Effects'],
      year: '2025',
      link: '#contact',
      // Replace with a real MP4/WebM path when available
      videoSrc: '',
      isSample: true
    },
    {
      id: 'nova-saas-explainer',
      title: 'Nova Workflow UI Explainer',
      category: 'Video Editing',
      filterKey: 'video',
      shortDescription: 'Crisp 60-second SaaS product walkthrough combining 2.5D UI callouts with clean kinetic pacing.',
      longDescription:
        'Sample software launch video designed for landing-page hero conversion. Highlights key product flows through zoomed cursor choreography, sharp callout pills, and subtle synth beds.',
      image: '',
      role: 'Motion & Video Editor',
      outcomes: [
        'Sample deliverable: Looping muted web hero MP4 + narrated full cut',
        'Vector-sharp UI mockups scaled cleanly at 60fps',
        'Modular intro/outro plates for localized campaign variants'
      ],
      tags: ['SaaS Motion', 'UI Animation', '60fps'],
      tools: ['After Effects', 'Premiere Pro', 'Illustrator'],
      year: '2026',
      link: '#contact',
      videoSrc: '',
      isSample: true
    },
    {
      id: 'obsidian-watch-retouch',
      title: 'Obsidian Chronos Product Retouch',
      category: 'Photo Editing',
      filterKey: 'photo',
      shortDescription: 'Macro studio cleanup, metallic reflection sculpting, and dust-free e-commerce compositing.',
      longDescription:
        'Sample commercial product retouching study. Demonstrates non-destructive frequency separation, specular highlight balancing on brushed titanium, and deep studio shadow grounding.',
      image: '',
      role: 'Senior Photo Retoucher',
      outcomes: [
        'Sample workflow: 16-bit layered PSD with editable reflection masks',
        'Consistent neutral background density for luxury storefront grids',
        'Exported WebP, AVIF, and print-resolution TIFF deliverables'
      ],
      tags: ['Product Cleanup', 'Compositing', 'Macro'],
      tools: ['Photoshop', 'Lightroom', 'Capture One'],
      year: '2026',
      link: '#contact',
      videoSrc: '',
      isSample: true
    },
    {
      id: 'solstice-editorial-grade',
      title: 'Solstice Editorial Colour Grade',
      category: 'Photo Editing',
      filterKey: 'photo',
      shortDescription: 'Cohesive nocturnal lookbook grading with natural skin preservation and neon rim separation.',
      longDescription:
        'Sample portrait & editorial post-production series. Balances cool cyan-violet ambient shadows against accurate natural highlights without muddy midtones or banding.',
      image: '',
      role: 'Photo Editor & Colour Specialist',
      outcomes: [
        'Sample suite: 18 cohesive campaign frames graded to unified tone curve',
        'Non-destructive dodge-and-burn and stray element removal',
        'Custom Lightroom/ACR preset documented for future campaign shoots'
      ],
      tags: ['Colour Grading', 'Retouching', 'Lookbook'],
      tools: ['Lightroom', 'Photoshop', 'Camera Raw'],
      year: '2025',
      link: '#contact',
      videoSrc: '',
      isSample: true
    },
    {
      id: 'synthwave-festival-poster',
      title: 'Midnight Frequency Festival Poster',
      category: 'Poster Design',
      filterKey: 'poster',
      shortDescription: 'Large-format A1 concert poster uniting brutalist grid type with luminous geometric depth.',
      longDescription:
        'Sample event poster concept crafted for an electronic music showcase. Built with razor-sharp display hierarchy, scalable vector waveforms, and social square/story adaptations.',
      image: '',
      role: 'Graphic & Poster Designer',
      outcomes: [
        'Sample print kit: A1 silkscreen separation + Instagram carousel kit',
        'High-contrast typographic hierarchy readable from 10 metres away',
        'Consistent visual key art across wristbands, stage screens, and flyers'
      ],
      tags: ['Event Poster', 'Key Art', 'Typography'],
      tools: ['Illustrator', 'Photoshop', 'Grid Systems'],
      year: '2026',
      link: '#contact',
      videoSrc: '',
      isSample: true
    },
    {
      id: 'monolith-exhibition-series',
      title: 'Monolith Design Week Identity',
      category: 'Poster Design',
      filterKey: 'poster',
      shortDescription: 'Three-part architectural exhibition poster series with modular Swiss framing and bold accents.',
      longDescription:
        'Sample cultural exhibition graphic system. Uses repeating geometric arc motifs, crisp monospaced schedule blocks, and restrained neon accents on deep obsidian paper stock.',
      image: '',
      role: 'Brand & Graphic Designer',
      outcomes: [
        'Sample deliverables: 3 cohesive B1 street posters + digital signage',
        'Strict modular grid allowing rapid speaker & date updates',
        'Print-proofed metallic ink and matte stock contrast ratios'
      ],
      tags: ['Graphic Identity', 'Exhibition', 'Poster Series'],
      tools: ['Illustrator', 'InDesign', 'Typography'],
      year: '2025',
      link: '#contact',
      videoSrc: '',
      isSample: true
    }
  ];

  /**
   * Generate a unique, category-distinct inline SVG data URI for any sample
   * project when `project.image` is empty. Zero external images required.
   * @param {Object} project
   * @returns {string}
   */
  app.generateProjectSvgUrl = function generateProjectSvgUrl(project) {
    const key = project.filterKey || 'web';
    const seed = Array.from(String(project.id || 'p')).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const shift = (seed % 5) * 14;
    const esc = (str) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    let art = '';
    if (key === 'web') {
      art = `
        <rect x="70" y="64" width="660" height="372" rx="14" fill="#181818" stroke="rgba(253,111,0,0.42)" stroke-width="1.5"/>
        <circle cx="104" cy="94" r="6" fill="#FF5C7A"/>
        <circle cx="126" cy="94" r="6" fill="#FD6F00"/>
        <circle cx="148" cy="94" r="6" fill="#3DDC97"/>
        <rect x="102" y="132" width="240" height="128" rx="10" fill="rgba(253,111,0,0.1)" stroke="rgba(253,111,0,0.3)"/>
        <rect x="364" y="132" width="330" height="56" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)"/>
        <rect x="364" y="204" width="156" height="196" rx="10" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.1)"/>
        <rect x="538" y="204" width="156" height="196" rx="10" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.1)"/>
        <path d="M122 ${235 - shift / 3} Q190 165 255 205 T324 162" fill="none" stroke="url(#grad)" stroke-width="3.5" stroke-linecap="round"/>
      `;
    } else if (key === 'brochure') {
      art = `
        <g transform="translate(${85 + shift / 2}, 70)">
          <rect x="0" y="16" width="210" height="340" rx="8" fill="#181818" stroke="rgba(255,255,255,0.12)"/>
          <rect x="210" y="0" width="210" height="360" rx="8" fill="#1F1F1F" stroke="rgba(253,111,0,0.45)"/>
          <rect x="420" y="16" width="210" height="340" rx="8" fill="#181818" stroke="rgba(255,255,255,0.14)"/>
          <rect x="234" y="34" width="162" height="140" rx="6" fill="url(#grad)" fill-opacity="0.24"/>
          <rect x="234" y="196" width="130" height="10" rx="5" fill="#FFFFFF" fill-opacity="0.75"/>
          <rect x="234" y="218" width="160" height="7" rx="3.5" fill="#A3A3A3" fill-opacity="0.45"/>
          <rect x="234" y="236" width="142" height="7" rx="3.5" fill="#A3A3A3" fill-opacity="0.45"/>
          <circle cx="525" cy="145" r="56" fill="none" stroke="url(#grad)" stroke-width="2.5" stroke-dasharray="8 8"/>
        </g>
      `;
    } else if (key === 'video') {
      art = `
        <rect x="84" y="68" width="632" height="270" rx="14" fill="#171717" stroke="rgba(253,111,0,0.36)"/>
        <polygon points="376,164 376,240 442,202" fill="url(#grad)"/>
        <circle cx="400" cy="202" r="56" fill="none" stroke="url(#grad)" stroke-width="2" stroke-opacity="0.75"/>
        <rect x="84" y="358" width="632" height="74" rx="10" fill="#1A1A1A" stroke="rgba(255,255,255,0.1)"/>
        <rect x="110" y="380" width="180" height="14" rx="7" fill="rgba(253,111,0,0.55)"/>
        <rect x="306" y="380" width="230" height="14" rx="7" fill="rgba(255,255,255,0.18)"/>
        <rect x="${260 + shift}" y="366" width="3" height="58" fill="#FD6F00"/>
      `;
    } else if (key === 'photo') {
      art = `
        <circle cx="400" cy="245" r="142" fill="none" stroke="url(#grad)" stroke-width="2" stroke-opacity="0.6"/>
        <circle cx="400" cy="245" r="${92 + (shift % 20)}" fill="rgba(253,111,0,0.09)" stroke="rgba(255,255,255,0.2)"/>
        <path d="M180 390 L330 220 L435 315 L520 235 L630 390 Z" fill="url(#grad)" fill-opacity="0.25" stroke="rgba(255,255,255,0.26)"/>
        <line x1="400" y1="68" x2="400" y2="432" stroke="#FD6F00" stroke-width="1.5" stroke-dasharray="6 6"/>
        <circle cx="400" cy="245" r="18" fill="#121212" stroke="#FD6F00" stroke-width="2"/>
      `;
    } else {
      art = `
        <rect x="235" y="42" width="330" height="416" rx="12" fill="#181818" stroke="url(#grad)" stroke-width="2"/>
        <circle cx="400" cy="200" r="${98 - shift / 2}" fill="url(#grad)" fill-opacity="0.28"/>
        <path d="M275 340 L525 140" stroke="#FD6F00" stroke-width="3" stroke-opacity="0.78"/>
        <rect x="270" y="352" width="180" height="18" rx="4" fill="#FFFFFF" fill-opacity="0.86"/>
        <rect x="270" y="382" width="250" height="10" rx="4" fill="#A3A3A3" fill-opacity="0.5"/>
      `;
    }

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#121212"/>
            <stop offset="100%" stop-color="#1B1B1B"/>
          </linearGradient>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FD6F00"/>
            <stop offset="100%" stop-color="#FF9642"/>
          </linearGradient>
        </defs>
        <rect width="800" height="500" fill="url(#bg)"/>
        <circle cx="${140 + shift}" cy="90" r="180" fill="#FD6F00" fill-opacity="0.06"/>
        <circle cx="${660 - shift}" cy="410" r="210" fill="#CA5900" fill-opacity="0.08"/>
        ${art}
        <text x="42" y="468" fill="#A3A3A3" font-family="monospace" font-size="15" letter-spacing="2">SAMPLE CONCEPT // ${esc(project.category).toUpperCase()}</text>
      </svg>
    `.trim();

    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  };
})(window.Portfolio = window.Portfolio || {});
