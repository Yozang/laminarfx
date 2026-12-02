/* ==========================================================================
   LAMINAR LABS — Single Source of Truth (v4.4 Free Release · Real Footage First)
   ========================================================================== */

window.LAMINAR_DATA = {
  brand: {
    name: "Laminar Labs",
    domain: "laminarfx.com",
    supportEmail: "support@laminarfx.com",
    businessEmail: "business@laminarfx.com",
    year: 2026
  },

  socials: {
    youtube: "https://youtube.com/@lamilabs",
    x: "https://x.com/lamilabs",
    telegram: "https://t.me/lamilabs",
    discord: "https://discord.gg/E2Uf5mysYD"
  },

  newsletter: {
    provider: "kit",
    formId: "10262389",
    uid: "8e888f58c1",
    endpoint: "https://app.kit.com/forms/10262389/subscriptions"
  },

  analytics: {
    ga4Id: "G-WH359144XV",
    ymId: 114784198
  },

  paddle: {
    enabled: false,
    environment: "production",
    clientToken: "",
    glazePriceId: "pri_01m8vdt0rgqfbx1eq4084497fb"
  },

  firebase: {
    apiKey: "AIzaSyB4v1IO3tJ9BARklfZU06FyfJ6kbLJjPhc",
    authDomain: "laminar-labs.firebaseapp.com",
    projectId: "laminar-labs",
    storageBucket: "laminar-labs.firebasestorage.app",
    messagingSenderId: "549566753757",
    appId: "1:549566753757:web:67bdfac4fbaeb118ea2434"
  },

  downloads: {
    speed: {
      version: "v4.4",
      fileName: "Laminar_Speed_v4.4_Setup.exe",
      size: "12.86 MB",
      url: "https://github.com/Yozang/laminarfx/releases/download/v4.4/Laminar_Speed_v4.4_Setup.exe",
      sha256: "22888E4B055EA252D7FC857A98D29CE66B55CBF7BE49AFAE2D3F40EADCAED0A0"
    }
  },

  /* Real Footage FIRST, Anime Comparisons LAST */
  speedComparisons: [
    {
      id: "birds",
      num: "01",
      name: "Birds in Flight",
      sub: "Live 60fps · Optical Flow",
      allowSplit: true,
      rightOptions: [
        { id: "laminar", label: "Laminar Speed 60fps", src: "/assets/demos/cmp3-laminar.mp4" },
        { id: "extreme", label: "Extreme Slow-Mo", src: "/assets/demos/cmp3-extreme.mp4", forceDual: true }
      ],
      leftOptions: [
        { id: "none", label: "Without Laminar", src: "/assets/demos/cmp3-none.mp4" },
        { id: "orig", label: "Original Source", src: "/assets/demos/cmp3-orig.mp4" }
      ]
    },
    {
      id: "track",
      num: "02",
      name: "Track Racing 3×",
      sub: "Live 60fps · High Speed",
      allowSplit: false,
      rightOptions: [
        { id: "laminar", label: "Laminar Speed 3×", src: "/assets/demos/cmp5-laminar.mp4" }
      ],
      leftOptions: [
        { id: "orig", label: "Original Footage", src: "/assets/demos/cmp5-orig.mp4" }
      ]
    },
    {
      id: "street",
      num: "03",
      name: "Street Traffic 3×",
      sub: "Live Action · Occlusion",
      allowSplit: false,
      rightOptions: [
        { id: "laminar", label: "Laminar Speed 3×", src: "/assets/demos/cmp4-laminar.mp4" }
      ],
      leftOptions: [
        { id: "orig", label: "Original Footage", src: "/assets/demos/cmp4-orig.mp4" }
      ]
    },
    {
      id: "anime1",
      num: "04",
      name: "Anime Scene I",
      sub: "vs Twixtor · SpeedX",
      allowSplit: true,
      rightOptions: [
        { id: "laminar", label: "Laminar Speed v4.4", src: "/assets/demos/cmp1-laminar.mp4" }
      ],
      leftOptions: [
        { id: "twixtor", label: "Twixtor", src: "/assets/demos/cmp1-twixtor.mp4" },
        { id: "speedx",  label: "SpeedX",  src: "/assets/demos/cmp1-speedx.mp4" }
      ]
    },
    {
      id: "anime2",
      num: "05",
      name: "Anime Scene II",
      sub: "vs Twixtor · SpeedX · Raw",
      allowSplit: true,
      rightOptions: [
        { id: "laminar", label: "Laminar Speed v4.4", src: "/assets/demos/cmp2-laminar.mp4" }
      ],
      leftOptions: [
        { id: "twixtor", label: "Twixtor", src: "/assets/demos/cmp2-twixtor.mp4" },
        { id: "speedx",  label: "SpeedX",  src: "/assets/demos/cmp2-speedx.mp4" },
        { id: "none",    label: "No Interpolation", src: "/assets/demos/cmp2-none.mp4" }
      ]
    }
  ],

  plugins: [
    {
      id: "speed",
      name: "Laminar Speed",
      version: "v4.4",
      status: "available",
      colorName: "Solar Amber",
      accentHex: "#A87000",
      glowHex: "#FFE600",
      logo: "/assets/logos/laminar-speed.jpg",
      cardVideo: "/assets/demos/card-speed.mp4",
      href: "speed.html"
    },
    {
      id: "glaze",
      name: "Laminar Glaze",
      version: "In Dev",
      status: "development",
      colorName: "Signal Crimson",
      accentHex: "#B81F1F",
      glowHex: "#FF1F1F",
      logo: "/assets/logos/laminar-glaze.jpg",
      cardVideo: "/assets/demos/card-glaze.mp4",
      href: "glaze.html",
      reels: [
        { id: "01", title: "Log-to-Filmic Grade Pass", desc: "Natural highlight roll-off and tonal contrast in 32-bit float.", file: "/assets/demos/glaze-01.mp4" },
        { id: "02", title: "Subtractive Density & Hues", desc: "Photochemical color saturation without harsh digital clipping.", file: "/assets/demos/glaze-02.mp4" },
        { id: "03", title: "Optical Halation & Bloom", desc: "Physically modeled highlight scatter tuned for live-action footage.", file: "/assets/demos/glaze-03.mp4" }
      ]
    },
    {
      id: "restyle",
      name: "Laminar Restyle",
      version: "In Dev",
      status: "development",
      colorName: "Orchid Magenta",
      accentHex: "#A11888",
      glowHex: "#F000FF",
      logo: "/assets/logos/laminar-restyle.jpg",
      cardVideo: "/assets/demos/card-restyle.mp4",
      href: "restyle.html",
      reels: [
        { id: "01", title: "Custom LoRA Style Transfer", desc: "Loading a local .safetensors LoRA directly inside your timeline.", file: "/assets/demos/restyle-01.mp4" },
        { id: "02", title: "Temporal Flicker Comparison", desc: "Raw per-frame inference vs Laminar optical-flow temporal coherence.", file: "/assets/demos/restyle-02.mp4" },
        { id: "03", title: "Masked Foreground Stylization", desc: "Isolating subjects cleanly with native alpha preservation.", file: "/assets/demos/restyle-03.mp4" }
      ]
    },
    {
      id: "depth",
      name: "Laminar Depth",
      version: "In Dev",
      status: "development",
      colorName: "Fjord Azure",
      accentHex: "#0062B5",
      glowHex: "#0099FF",
      logo: "/assets/logos/laminar-depth.jpg",
      cardVideo: "/assets/demos/card-depth.mp4",
      href: "depth.html",
      reels: [
        { id: "01", title: "16-Bit Z-Depth Extraction", desc: "Smooth foreground-to-background depth from handheld footage.", file: "/assets/demos/depth-01.mp4" },
        { id: "02", title: "Surface Normal Relighting", desc: "Driving directional 3D key lights in composite space.", file: "/assets/demos/depth-02.mp4" },
        { id: "03", title: "Depth-Driven Lens Defocus", desc: "Post rack-focusing without 8-bit banding or edge halos.", file: "/assets/demos/depth-03.mp4" }
      ]
    }
  ]
};
