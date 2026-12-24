/* ==========================================================================
   LAMINAR LABS — Single Source of Truth (Laminar Speed V5 · v5.0.2 Windows + macOS Free Release)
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

  tutorials: {
    speed: {
      youtubeId: "wdWXKLdQXRM",
      url: "https://www.youtube.com/watch?v=wdWXKLdQXRM",
      title: "This FREE Plugin Just Replaced Twixtor (Fast Tutorial)",
      poster: "/assets/demos/speed-tutorial-thumb.jpg?v=2"
    }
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

  api: {
    baseUrl: "https://api.laminarfx.com"
  },

  dodo: {
    enabled: true,
    mode: "live",
    glazeProductId: "pdt_0NtjgVU7hI6kYnKyXeEOB",
    launchPriceUsd: 29,
    regularPriceUsd: 49,
    launchPromoNote: "Launch price for 1 month · Regular $49 next month",
    isPreorder: false,
    checkoutBaseUrl: "https://checkout.dodopayments.com/buy/"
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
      version: "v5.0.2",
      fileName: "Laminar_Speed_v5.0.2_Setup.exe",
      size: "14.68 MB",
      url: "https://github.com/Yozang/laminarfx/releases/download/v5.0.2/Laminar_Speed_v5.0.2_Setup.exe",
      sha256: "8CA74C8F8D5B7402B204B3AB8A18953E57C49E1699DEA0DDEA27ED876D7D73D4"
    },
    speedMacos: {
      version: "v5.0.2",
      fileName: "Laminar_Speed_v5.0.2_macOS_Universal.dmg",
      size: "13.71 MB",
      url: "https://github.com/Yozang/laminarfx/releases/download/v5.0.2/Laminar_Speed_v5.0.2_macOS_Universal.dmg",
      sha256: "046BC1DD235A64359222E50507F0B9410FEACB2C2D9FE2AA9C8CFBDF6C52D395"
    },
    glaze: {
      version: "v1.0.2",
      unifiedBinary: "Laminar_Glaze.aex",
      binarySize: "2.34 MB",
      binarySha256: "131E902D27F93A24B7039AFCDFDCA24F3DBAD5D8908776BBF9F62AA04B50768D",
      macosBinarySha256: "7b189e179a8e4c42a3159dd031f28853d5b793269078eb9819b81fe8695ed91f",
      installer: {
        ready: true,
        fileName: "Laminar_Glaze_v1.0.2_Setup.exe",
        size: "3.01 MB",
        url: "https://dl.laminarfx.com/glaze/v1.0.2/Laminar_Glaze_v1.0.2_Setup.exe",
        sha256: "E9CA8ADF4F7D9A452F2A03B33D8EC72538CBD20ADF829436EA797AF261C5B21F"
      },
      macos: {
        ready: true,
        fileName: "Laminar_Glaze_v1.0.2_macOS_Universal.dmg",
        size: "2.45 MB",
        url: "https://dl.laminarfx.com/glaze/v1.0.2/Laminar_Glaze_v1.0.2_macOS_Universal.dmg",
        sha256: "a4c8c2b42af9694a38d760da77cbfe1bdacc17086cc2ede3f42749ce7649a53d"
      },
      macosPkg: {
        ready: true,
        fileName: "Laminar_Glaze_v1.0.2_macOS_Universal.pkg",
        size: "1.81 MB",
        url: "https://dl.laminarfx.com/glaze/v1.0.2/Laminar_Glaze_v1.0.2_macOS_Universal.pkg",
        sha256: "f47c9b947dce55d89f885ddb0a4ddef54b5ac597f570d1b5abd6c2bcdf27f8e8"
      },
      portable: {
        ready: true,
        fileName: "Laminar_Glaze_v1.0.2_Portable.zip",
        size: "0.90 MB",
        url: "https://dl.laminarfx.com/glaze/v1.0.2/Laminar_Glaze_v1.0.2_Portable.zip",
        sha256: "055E321BA755E01C4C0AC0ADE1E091CEA77E6090C8426D87A1190CC5B51DE087"
      }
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
        { id: "laminar", label: "Laminar Speed V5", src: "/assets/demos/cmp1-laminar.mp4" }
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
        { id: "laminar", label: "Laminar Speed V5", src: "/assets/demos/cmp2-laminar.mp4" }
      ],
      leftOptions: [
        { id: "twixtor", label: "Twixtor", src: "/assets/demos/cmp2-twixtor.mp4" },
        { id: "speedx",  label: "SpeedX",  src: "/assets/demos/cmp2-speedx.mp4" },
        { id: "none",    label: "No Interpolation", src: "/assets/demos/cmp2-none.mp4" }
      ]
    }
  ],

  /* Laminar Glaze Live Grading Demos (Extensible: add Live-Action & more Anime scenes here) */
  glazeDemos: [
    {
      id: "anime-01",
      num: "01",
      name: "Anime Scene I",
      category: "Anime",
      sub: "11 Presets · Full HD 1080p",
      raw: { label: "Raw Source", src: "/assets/demos/glaze/anime-01/raw.mp4?v=2" },
      presets: [
        { id: "p01", num: "01", label: "Preset 01", swatch: "#E08C7E", src: "/assets/demos/glaze/anime-01/p11.mp4?v=2" },
        { id: "p02", num: "02", label: "Preset 02", swatch: "#C87A52", src: "/assets/demos/glaze/anime-01/p10.mp4?v=2" },
        { id: "p03", num: "03", label: "Preset 03", swatch: "#A94DF0", src: "/assets/demos/glaze/anime-01/p09.mp4?v=2" },
        { id: "p04", num: "04", label: "Preset 04", swatch: "#3FA8A2", src: "/assets/demos/glaze/anime-01/p08.mp4?v=2" },
        { id: "p05", num: "05", label: "Preset 05", swatch: "#4DB8D8", src: "/assets/demos/glaze/anime-01/p07.mp4?v=2" },
        { id: "p06", num: "06", label: "Preset 06", swatch: "#78B852", src: "/assets/demos/glaze/anime-01/p06.mp4?v=2" },
        { id: "p07", num: "07", label: "Preset 07", swatch: "#9C8FA8", src: "/assets/demos/glaze/anime-01/p05.mp4?v=2" },
        { id: "p08", num: "08", label: "Preset 08", swatch: "#9E8255", src: "/assets/demos/glaze/anime-01/p04.mp4?v=2" },
        { id: "p09", num: "09", label: "Preset 09", swatch: "#4E54A8", src: "/assets/demos/glaze/anime-01/p03.mp4?v=2" },
        { id: "p10", num: "10", label: "Preset 10", swatch: "#C2973E", src: "/assets/demos/glaze/anime-01/p02.mp4?v=2" },
        { id: "p11", num: "11", label: "Preset 11", swatch: "#9A865B", src: "/assets/demos/glaze/anime-01/p01.mp4?v=2" }
      ]
    }
  ],

  plugins: [
    {
      id: "speed",
      name: "Laminar Speed",
      version: "v5.0.2",
      status: "available",
      colorName: "Solar Amber",
      accentHex: "#A87000",
      glowHex: "#FFE600",
      logo: "/assets/logos/laminar-speed.jpg",
      cardVideo: "/assets/demos/card-speed.mp4",
      href: "/speed"
    },
    {
      id: "glaze",
      name: "Laminar Glaze",
      version: "v1.0.2",
      status: "available",
      colorName: "Signal Crimson",
      accentHex: "#B81F1F",
      glowHex: "#FF1F1F",
      logo: "/assets/logos/laminar-glaze.jpg",
      cardVideo: "/assets/demos/card-glaze.mp4",
      href: "/glaze",
      reels: [
        { id: "01", title: "Log-to-Filmic Grade Pass", desc: "Natural highlight roll-off and tonal contrast in 32-bit float.", file: "/assets/demos/glaze-01.mp4" },
        { id: "02", title: "Subtractive Density & Hues", desc: "Photochemical color saturation without harsh digital clipping.", file: "/assets/demos/glaze-02.mp4" },
        { id: "03", title: "Optical Halation & Bloom", desc: "Physically modeled highlight scatter tuned for live-action footage.", file: "/assets/demos/glaze-03.mp4" }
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
      href: "/depth",
      reels: [
        { id: "01", title: "16-Bit Z-Depth Extraction", desc: "Smooth foreground-to-background depth from handheld footage.", file: "/assets/demos/depth-01.mp4" },
        { id: "02", title: "Surface Normal Relighting", desc: "Driving directional 3D key lights in composite space.", file: "/assets/demos/depth-02.mp4" },
        { id: "03", title: "Depth-Driven Lens Defocus", desc: "Post rack-focusing without 8-bit banding or edge halos.", file: "/assets/demos/depth-03.mp4" }
      ]
    }
  ]
};
