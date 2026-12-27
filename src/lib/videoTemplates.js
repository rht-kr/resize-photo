/**
 * Trending Cinematic Video Styles (6), Ready-Made Templates (16),
 * Stylish Motion Presets (15), Premium Transitions (20), & Stylish Typography (15).
 * Every style & template applies real Video Lab parameters in one click!
 */

export const CINEMATIC_STYLES = [
  {
    id: 'hollywood-cinematic',
    label: 'Hollywood Cinematic',
    desc: 'Movie grading & dramatic lighting',
    swatch: 'linear-gradient(135deg,#0f3d4c,#e09f3e)',
    apply: { lutId: 'hollywood', brightness: 96, contrast: 122, saturation: 112, vignette: 30, grain: 14, letterbox: true, lightLeak: false, vfxId: 'none', zoomPreset: 'zoom-in', fadeIn: 0.5, fadeOut: 0.6 },
  },
  {
    id: 'dark-moody',
    label: 'Dark Moody',
    desc: 'Deep shadows & luxury contrast',
    swatch: 'linear-gradient(135deg,#09090b,#334155)',
    apply: { lutId: 'dark-cinematic', brightness: 86, contrast: 132, saturation: 76, vignette: 45, grain: 12, letterbox: true, lightLeak: false, vfxId: 'cinematic-fog', zoomPreset: 'zoom-in', fadeIn: 0.6, fadeOut: 0.8 },
  },
  {
    id: 'golden-hour-style',
    label: 'Golden Hour',
    desc: 'Warm sunlight & glowing atmosphere',
    swatch: 'linear-gradient(135deg,#f59e0b,#ef4444)',
    apply: { lutId: 'golden-hour', brightness: 108, contrast: 112, saturation: 126, vignette: 18, grain: 6, letterbox: false, lightLeak: true, vfxId: 'lens-flare', zoomPreset: 'zoom-out', fadeIn: 0.4, fadeOut: 0.5 },
  },
  {
    id: 'cyberpunk-neon',
    label: 'Cyberpunk Neon',
    desc: 'Electric blue, purple & neon glow',
    swatch: 'linear-gradient(135deg,#6366f1,#ec4899)',
    apply: { lutId: 'cyberpunk', brightness: 102, contrast: 128, saturation: 155, vignette: 26, grain: 8, letterbox: false, lightLeak: false, vfxId: 'neon-dust', zoomPreset: 'punch', fadeIn: 0.25, fadeOut: 0.4 },
  },
  {
    id: 'retro-vintage',
    label: 'Retro Vintage',
    desc: 'Film grain, faded tones & VHS feel',
    swatch: 'linear-gradient(135deg,#7c2d12,#fde68a)',
    apply: { lutId: 'vintage', brightness: 100, contrast: 94, saturation: 82, vignette: 32, grain: 48, letterbox: false, lightLeak: true, vfxId: 'film-scratches', zoomPreset: 'pan-lr', fadeIn: 0.4, fadeOut: 0.5 },
  },
  {
    id: 'luxury-fashion',
    label: 'Luxury Fashion',
    desc: 'Premium editorial contrast & clean frame',
    swatch: 'linear-gradient(135deg,#18181b,#f5d0c5)',
    apply: { lutId: 'portrait-pro', brightness: 104, contrast: 120, saturation: 108, vignette: 22, grain: 4, letterbox: true, lightLeak: false, vfxId: 'bokeh', zoomPreset: 'zoom-in', fadeIn: 0.5, fadeOut: 0.6 },
  },
]

export const VIDEO_TEMPLATES = [
  { id: 'ig-reels', label: 'Instagram Reels', tag: '9:16', presetId: 'reel', outW: 720, outH: 1280, fitMode: 'blur-fit', lutId: 'vibrant', vfxId: 'gold-sparkles', zoomPreset: 'zoom-in', fadeIn: 0.3, fadeOut: 0.4, progressBar: true, caption: 'NEW REEL ✨' },
  { id: 'yt-intro', label: 'YouTube Intro', tag: '16:9', presetId: 'yt-hd', outW: 1280, outH: 720, fitMode: 'cover', lutId: 'hollywood', vfxId: 'lens-flare', zoomPreset: 'zoom-in', fadeIn: 0.5, fadeOut: 0.5, letterbox: true, caption: 'WELCOME BACK' },
  { id: 'love-story', label: 'Love Story', tag: '9:16', presetId: 'reel', outW: 720, outH: 1280, fitMode: 'blur-fit', lutId: 'warm-portrait', vfxId: 'heart-particles', zoomPreset: 'zoom-out', fadeIn: 0.6, fadeOut: 0.8, lightLeak: true, caption: 'Forever & Always ❤️' },
  { id: 'birthday', label: 'Birthday Special', tag: '9:16', presetId: 'reel', outW: 720, outH: 1280, fitMode: 'blur-fit', lutId: 'summer-vibes', vfxId: 'confetti', zoomPreset: 'zoom-in', fadeIn: 0.4, fadeOut: 0.6, caption: 'Happy Birthday 🎉' },
  { id: 'motivational', label: 'Motivational Edit', tag: '9:16', presetId: 'reel', outW: 720, outH: 1280, fitMode: 'cover', lutId: 'dark-cinematic', vfxId: 'cinematic-fog', zoomPreset: 'zoom-in', fadeIn: 0.5, fadeOut: 0.7, letterbox: true, caption: 'NEVER GIVE UP' },
  { id: 'travel-film', label: 'Travel Film', tag: '21:9', presetId: 'cinema-219', outW: 1280, outH: 548, fitMode: 'cover', lutId: 'teal-orange', vfxId: 'light-leak', zoomPreset: 'pan-lr', fadeIn: 0.6, fadeOut: 0.8, letterbox: true, caption: 'WANDERLUST' },
  { id: 'attitude', label: 'Attitude Status', tag: '9:16', presetId: 'reel', outW: 720, outH: 1280, fitMode: 'cover', lutId: 'dramatic-contrast', vfxId: 'fire-sparks', zoomPreset: 'punch', fadeIn: 0.25, fadeOut: 0.4, caption: 'OWN THE GAME 🔥' },
  { id: 'sad-story', label: 'Sad Story', tag: '9:16', presetId: 'reel', outW: 720, outH: 1280, fitMode: 'blur-fit', lutId: 'moody-blue', vfxId: 'rain', zoomPreset: 'zoom-out', fadeIn: 0.8, fadeOut: 1.0, caption: 'Silent Memories…' },
  { id: 'wedding', label: 'Wedding Highlights', tag: '16:9', presetId: 'yt-hd', outW: 1280, outH: 720, fitMode: 'cover', lutId: 'golden-glow', vfxId: 'bokeh', zoomPreset: 'zoom-in', fadeIn: 0.8, fadeOut: 1.0, lightLeak: true, caption: 'A Beautiful Beginning' },
  { id: 'festival', label: 'Festival Special', tag: '9:16', presetId: 'reel', outW: 720, outH: 1280, fitMode: 'blur-fit', lutId: 'golden-hour', vfxId: 'gold-sparkles', zoomPreset: 'zoom-in', fadeIn: 0.4, fadeOut: 0.5, caption: 'Festive Vibes ✨' },
  { id: 'gaming', label: 'Gaming Montage', tag: '16:9', presetId: 'yt-hd', outW: 1280, outH: 720, fitMode: 'cover', lutId: 'cyberpunk', vfxId: 'rgb-glitch', zoomPreset: 'punch', fadeIn: 0.2, fadeOut: 0.3, caption: 'VICTORY MODE' },
  { id: 'cinema-portrait', label: 'Cinematic Portrait', tag: '4:5', presetId: 'ig-45', outW: 720, outH: 900, fitMode: 'cover', lutId: 'portrait-pro', vfxId: 'bokeh', zoomPreset: 'zoom-in', fadeIn: 0.5, fadeOut: 0.6, caption: '' },
  { id: 'business', label: 'Business Promotion', tag: '1:1', presetId: 'square', outW: 720, outH: 720, fitMode: 'blur-fit', lutId: 'movie-lut', vfxId: 'none', zoomPreset: 'zoom-in', fadeIn: 0.3, fadeOut: 0.4, progressBar: true, caption: 'GROW YOUR BRAND' },
  { id: 'product-ad', label: 'Product Advertisement', tag: '9:16', presetId: 'reel', outW: 720, outH: 1280, fitMode: 'blur-fit', lutId: 'vibrant', vfxId: 'star-glow', zoomPreset: 'zoom-in', fadeIn: 0.3, fadeOut: 0.4, caption: 'SHOP NOW' },
  { id: 'portfolio', label: 'Portfolio Intro', tag: '16:9', presetId: 'yt-hd', outW: 1280, outH: 720, fitMode: 'cover', lutId: 'matte', vfxId: 'none', zoomPreset: 'pan-rl', fadeIn: 0.5, fadeOut: 0.6, caption: 'CREATIVE STUDIO' },
  { id: 'before-after', label: 'Before / After Reveal', tag: '4:5', presetId: 'ig-45', outW: 720, outH: 900, fitMode: 'cover', lutId: 'action-movie', vfxId: 'lens-flare', zoomPreset: 'pan-lr', fadeIn: 0.2, fadeOut: 0.4, caption: 'BEFORE → AFTER' },
]

export const STYLISH_MOTION_PRESETS = [
  { id: 'speed-ramp', label: 'Speed Ramp', desc: 'Slow → fast', zoomPreset: 'punch', speed: 1.5 },
  { id: 'velocity', label: 'Velocity Edit', desc: 'Beat speed change', zoomPreset: 'punch', speed: 1.25 },
  { id: 'smooth-zoom', label: 'Smooth Zoom', desc: 'Smooth camera zoom', zoomPreset: 'zoom-in', speed: 1 },
  { id: 'orbit-3d', label: '3D Camera Orbit', desc: 'Around subject', zoomPreset: 'pan-lr', speed: 1 },
  { id: 'whip-pan', label: 'Whip Pan', desc: 'Fast swipe', zoomPreset: 'pan-rl', speed: 1.25 },
  { id: 'dolly-zoom', label: 'Dolly Zoom', desc: 'Dramatic movie zoom', zoomPreset: 'zoom-in', speed: 0.75 },
  { id: 'slow-mo', label: 'Slow Motion', desc: 'Slow cinematic', zoomPreset: 'zoom-in', speed: 0.5 },
  { id: 'hyperlapse', label: 'Hyperlapse', desc: 'Fast moving footage', zoomPreset: 'zoom-out', speed: 2 },
  { id: 'motion-blur', label: 'Motion Blur', desc: 'Subject blur', zoomPreset: 'pan-lr', speed: 1.25 },
  { id: 'bounce', label: 'Bounce Motion', desc: 'Beat bounce', zoomPreset: 'punch', speed: 1 },
  { id: 'shake-pro', label: 'Shake Pro', desc: 'Pro shake feel', zoomPreset: 'punch', speed: 1 },
  { id: 'parallax-3d', label: 'Parallax 3D', desc: 'Depth movement', zoomPreset: 'zoom-out', speed: 1 },
  { id: 'spin', label: 'Spin Motion', desc: 'Rotating vibe', zoomPreset: 'pan-rl', speed: 1 },
  { id: 'flash-zoom', label: 'Flash Zoom', desc: 'Flash + zoom', zoomPreset: 'punch', speed: 1.25 },
  { id: 'glitch-motion', label: 'Glitch Motion', desc: 'Digital distort', zoomPreset: 'punch', speed: 1 },
]

export const PREMIUM_TRANSITIONS = [
  'Flash White', 'Flash Black', 'Zoom Blur', 'Spin Blur', 'RGB Glitch',
  '3D Cube', 'Film Burn', 'Light Leak', 'Liquid Transition', 'Warp Transition',
  'Swipe Reveal', 'Smooth Morph', 'Shake Cut', 'Camera Whip', 'Mask Transition',
  'Radial Blur', 'Stretch Zoom', 'Pixel Dissolve', 'Split Screen', 'Motion Wipe',
]

export const STYLISH_TYPOGRAPHY = [
  '3D Metallic Text', 'Gold Chrome Text', 'Neon Glowing Text', 'Liquid Text',
  'Fire Text', 'Smoke Reveal Text', 'Glitch Typography', 'Cinematic Subtitle',
  'Auto Captions', 'Animated Lyrics', 'Bold Kinetic Typography', 'Rotating 3D Title',
  'Logo Intro Animation', 'Name Reveal', 'Trending Reel Captions',
]
