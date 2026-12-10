/* ==========================================================================
   js/config.js — Single Source of Truth for Brand, Content & Feature Flags
   ==========================================================================
   Edit the values below to personalise your portfolio in under 5 minutes.
   Open ?edit=1 (or press Ctrl+Shift+E) for live local preview editing.
   ========================================================================== */

(function (app) {
  'use strict';

  app.siteConfig = {
    brand: {
      // Short logo wordmark displayed top-left in the navbar (e.g. 'LOGO' or your brand).
      logoText: 'LOGO',
      // Small greeting line above your name in the hero ("Hi I am").
      greeting: 'Hi I am',
      // Your display name shown below the greeting, in the navbar/footer, and SEO schema.
      name: 'AMILINENI YASWANTH',
      // 2-character initials used in the preloader monogram.
      initials: 'AY',
      // Primary display role headline in the hero (orange gradient).
      title: 'VIDEO CUM PHOTO/BROCHURE EDITOR',
      // Six core service titles cycled in the hero headline text effect.
      rotatingTitles: [
        'VIDEO CUM PHOTO/BROCHURE EDITOR',
        'Web Development',
        'Brochure Design',
        'Video Editing',
        'Photo Editing',
        'Poster & Graphic Design'
      ]
    },

    profile: {
      // Portrait image shown inside the hero profile circle.
      image: 'assets/images/profile-portrait.png',
      imageAlt: 'Portrait of AMILINENI YASWANTH',
      availability: 'Open for projects',
      intro:
        'I design and build high-converting websites, editorial print layouts, and crisp visual campaigns—combining clean frontend code with sharp creative direction.',
      aboutStory:
        'Working across frontend engineering, UI/UX design, print collateral, and post-production lets me guide projects from initial concept to launch without handoff gaps. Every detail is crafted for clarity, speed, and accessibility.',
      // 3-column stat bar inside the hero (clearly marked as sample editable numbers).
      stats: [
        { value: 5, suffix: '+', label: 'Experiences (Sample)' },
        { value: 20, suffix: '+', label: 'Projects Done (Sample)' },
        { value: 6, suffix: '', label: 'Core Disciplines' }
      ]
    },

    resume: {
      // Place your real PDF at assets/resume/resume.pdf before publishing.
      path: 'assets/resume/resume.pdf',
      downloadName: 'AMILINENI-YASWANTH-CV.pdf'
    },

    socials: {
      // Clearly marked placeholder contact details — replace before publishing.
      email: 'hello@yourdomain.com',
      whatsappNumber: '919010602669',
      whatsappDisplay: '+91 9010602669',
      whatsappMessage: 'Hi',
      linkedin: 'https://linkedin.com/in/your-handle',
      github: 'https://github.com/your-handle',
      instagram: 'https://instagram.com/your-handle'
    },

    seo: {
      title: 'AMILINENI YASWANTH — VIDEO CUM PHOTO/BROCHURE EDITOR | Freelance Portfolio',
      description:
        'Freelance portfolio of AMILINENI YASWANTH: web development, UI/UX design, brochure design, video editing, photo retouching, and poster design.',
      url: 'https://yourdomain.com/'
    },

    theme: {
      // Signature Ember Orange palette matching the dark editorial template.
      accent: '#FD6F00',
      accentDeep: '#C94B00'
    },

    features: {
      cursor: true,
      particles: true,
      profileOrbit: true,
      grain: true,
      preloader: true
    },

    metallicLogo: {
      color: '#ffffff',
      scale: 0.78,
      edgeBend: 0.7,
      density: 2.5,
      softness: 0.12,
      dispersion: 0.3,
      distortion: 0.07,
      angle: 70,
      speed: 0.85
    },

    antigravity: {
      // React Bits <Antigravity /> scoped strictly to the orbit around the profile circle.
      colors: ['#FD6F00', '#FF9E4F', '#FFB377'],
      colorMode: 'conic',
      colorSpeed: 0.05,
      particleShape: 'capsule',
      count: 780,
      particleSize: 0.95,
      particleVariance: 1,
      magnetRadius: 12,
      ringRadius: 9.5,
      fieldStrength: 12,
      waveAmplitude: 0.35,
      waveCount: 3,
      waveSpeed: 0.4,
      rotationSpeed: 0.45,
      pulseSpeed: 3,
      depthFactor: 1,
      ambient: 0.12,
      lerpSpeed: 0.05,
      autoAnimate: true,
      interactive: true,
      clickBurst: true,
      intro: true,
      opacity: 0.95
    },

    particles: {
      // React Bits <Particles /> continuous WebGL2 background field.
      particleColors: ['#FD6F00', '#FF9E4F', '#FFFFFF'],
      particleCount: 308,
      particleSpread: 10,
      speed: 0.14,
      particleBaseSize: 100,
      sizeRandomness: 1,
      shape: 'circle',
      glow: 0.55,
      twinkle: 0.35,
      depthOfField: 0,
      connections: false,
      connectionDistance: 110,
      drift: 'up',
      driftSpeed: 0.55,
      moveParticlesOnHover: true,
      hoverEffect: 'parallax',
      particleHoverFactor: 1,
      hoverRadius: 140,
      clickBurst: true,
      alphaParticles: true,
      cameraDistance: 20,
      disableRotation: false,
      variation: 0,
      intro: true,
      opacity: 0.78
    }
  };
})(window.Portfolio = window.Portfolio || {});
