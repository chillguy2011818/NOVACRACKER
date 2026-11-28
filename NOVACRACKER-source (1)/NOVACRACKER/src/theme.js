// Builds the CSS injected into YouTube. Only transform/opacity animations are used.
const PALETTES = {
  pure:   { bg: '#000000', raised: '#080808', layer: '#151515', fg: '#FFFFFF', fg2: '#808080', border: '#151515' },
  amoled: { bg: '#000000', raised: '#000000', layer: '#0d0d0d', fg: '#F5F5F5', fg2: '#808080', border: '#1a1a1a' },
  dark:   { bg: '#151515', raised: '#1e1e1e', layer: '#2a2a2a', fg: '#F5F5F5', fg2: '#9a9a9a', border: '#303030' },
  white:  { bg: '#FFFFFF', raised: '#F5F5F5', layer: '#e9e9e9', fg: '#000000', fg2: '#606060', border: '#dcdcdc' }
};
const FONTS = {
  system: `'Segoe UI', Roboto, Arial, sans-serif`,
  mono: `Consolas, 'Cascadia Mono', monospace`,
  serif: `Georgia, 'Times New Roman', serif`,
  geometric: `'Century Gothic', 'Trebuchet MS', 'Segoe UI', sans-serif`
};

// LOW / BALANCED / ULTRA override the individual toggles.
function effective(s) {
  const e = { ...s };
  if (s.perf === 'low') { e.anim = false; e.hover = false; e.bgEffect = false; e.glass = false; e.motion = 0; }
  else if (s.perf === 'balanced') { e.glass = false; e.motion = 1; }
  else { e.glass = true; e.motion = 2; }
  return e;
}

function buildCSS(settings) {
  const s = effective(settings);
  const p = s.theme === 'custom'
    ? { bg: s.customBg, raised: s.customBg, layer: s.customBg, fg: s.customFg, fg2: '#808080', border: '#808080' }
    : PALETTES[s.theme] || PALETTES.amoled;
  const dur = (0.22 / Math.max(0.25, s.animSpeed)).toFixed(3);
  const scale = (1 + 0.05 * (s.intensity / 100)).toFixed(3);
  const r = s.radius;
  const alpha = 1 - (s.transparency / 100) * 0.6;
  const gap = (16 * s.spacing / 100).toFixed(1);
  const A = s.accent;

  return `
html{
  --yt-spec-base-background:${p.bg}!important;
  --yt-spec-raised-background:${p.raised}!important;
  --yt-spec-menu-background:${p.raised}!important;
  --yt-spec-general-background-a:${p.bg}!important;
  --yt-spec-general-background-b:${p.bg}!important;
  --yt-spec-general-background-c:${p.layer}!important;
  --yt-spec-text-primary:${p.fg}!important;
  --yt-spec-text-secondary:${p.fg2}!important;
  --yt-spec-10-percent-layer:${p.border}!important;
  --yt-spec-badge-chip-background:${p.layer}!important;
  --yt-spec-call-to-action:${A}!important;
  --yt-spec-themed-blue:${A}!important;
  --nc-dur:${dur}s; --nc-scale:${scale}; --nc-r:${r}px;
  background:${p.bg}!important;
}
ytd-app{ --app-drawer-width:${s.sidebarWidth}px!important; font-family:${FONTS[s.font] || FONTS.system}; }
ytd-app, ytd-app yt-formatted-string, ytd-app span, ytd-app a{ font-family:inherit; }
ytd-masthead, #masthead-container{ background:${p.bg}!important; border-bottom:1px solid ${p.border}; }
ytd-guide-renderer, ytd-mini-guide-renderer, tp-yt-app-drawer #guide-inner-content{ background:${p.bg}!important; }
ytd-rich-grid-renderer{ --ytd-rich-grid-item-margin:${gap}px; }
${s.compact ? `ytd-rich-item-renderer{margin-bottom:8px!important} ytd-guide-entry-renderer{--paper-item-min-height:36px}` : ''}
yt-img-shadow, ytd-thumbnail a.yt-simple-endpoint, ytd-thumbnail, #thumbnail, ytd-playlist-thumbnail,
yt-chip-cloud-chip-renderer, ytd-searchbox #search-input, #search-icon-legacy,
tp-yt-paper-dialog, ytd-menu-popup-renderer, ytd-multi-page-menu-renderer, .yt-spec-button-shape-next{ border-radius:${r}px!important; }
.ytp-play-progress, .ytp-swatch-background-color{ background:${A}!important; }
.ytp-scrubber-button{ background:${A}!important; }
tp-yt-iron-dropdown #contentWrapper, ytd-popup-container tp-yt-paper-dialog{
  background:color-mix(in srgb, ${p.raised} ${Math.round(alpha * 100)}%, transparent)!important;
  border:1px solid ${p.border};
  ${s.glass ? 'backdrop-filter:blur(10px);' : ''}
}
::-webkit-scrollbar{width:10px;height:10px} ::-webkit-scrollbar-thumb{background:${p.layer};border-radius:10px;border:2px solid ${p.bg}}
${s.bgEffect ? `
html::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.07;
  background:radial-gradient(60% 40% at 80% 0%, ${p.fg}, transparent 70%);
  ${s.motion >= 2 ? 'animation:nc-glow 12s ease-in-out infinite alternate;will-change:opacity;' : ''}}
@keyframes nc-glow{from{opacity:.04}to{opacity:.10}}` : ''}
${s.anim ? `
@keyframes nc-fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
ytd-page-manager > *:not([hidden]){ animation:nc-fade calc(var(--nc-dur)*1.6) ease-out both; }
ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer{ animation:nc-fade calc(var(--nc-dur)*1.6) ease-out both; }
tp-yt-iron-dropdown, ytd-popup-container tp-yt-paper-dialog{ animation:nc-fade var(--nc-dur) ease-out both; }
ytd-guide-entry-renderer, yt-chip-cloud-chip-renderer, .yt-spec-button-shape-next{ transition:transform var(--nc-dur) ease, opacity var(--nc-dur) ease; }
ytd-guide-entry-renderer:active, .yt-spec-button-shape-next:active{ transform:scale(.97); }
` : ''}
${s.hover ? `
ytd-rich-item-renderer ytd-thumbnail, ytd-video-renderer ytd-thumbnail, ytd-compact-video-renderer ytd-thumbnail{ transition:transform var(--nc-dur) ease; will-change:transform; }
ytd-rich-item-renderer:hover ytd-thumbnail, ytd-video-renderer:hover ytd-thumbnail{ transform:scale(var(--nc-scale)); }
ytd-guide-entry-renderer:hover{ transform:translateX(2px); }
` : ''}
html.nc-paused *, html.nc-paused *::before, html.nc-paused *::after{ animation-play-state:paused!important; }
html.nc-min *{ animation:none!important; transition:none!important; }
@media (prefers-reduced-motion: reduce){ *,*::before,*::after{ animation:none!important; transition:none!important; } }
`;
}
module.exports = { buildCSS, PALETTES, effective };
