// =========================================================================
// QR STUDIO - Lógica de Generación Client-Side, Legibilidad y Exportación
// =========================================================================

const state = {
  activeTab: 'url',
  phoneMode: 'wa',
  fgColor: '#0F172A',
  bgColor: '#FFFFFF',
  bgTransparent: false,
  dotStyle: 'square',
  cornerSquareStyle: 'square',
  cornerDotStyle: 'square',
  logoDataUrl: null,
  logoSizeLinear: 0.44, // 0.38 - 0.50 (~15% - 25% del área total)
  logoMargin: 6,
  exportResolution: 1000,
  showAds: true
};

const PREVIEW_SIZE = 248;
let debounceTimer = null;
let toastTimer = null;

const hasQrLib = typeof QRCodeStyling !== 'undefined';

function createFallbackSvg(size, fg, bg) {
  const fillBg = bg === 'transparent' ? 'none' : bg;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 29 29" shape-rendering="crispEdges">
    <rect width="29" height="29" fill="${fillBg}"/>
    <path fill="${fg}" d="M2,2h7v7h-7z M3,3v5h5v-5z M4,4h3v3h-3z M20,2h7v7h-7z M21,3v5h5v-5z M22,4h3v3h-3z M2,20h7v7h-7z M3,21v5h5v-5z M4,22h3v3h-3z M11,2h2v2h-2z M15,2h2v3h-2z M11,6h3v2h-3z M16,6h2v2h-2z M2,11h3v2h-3z M7,11h2v3h-2z M11,10h3v3h-3z M16,11h2v2h-2z M20,11h3v2h-3z M25,11h2v3h-2z M2,15h2v3h-2z M6,16h3v2h-3z M11,15h2v2h-2z M15,15h3v3h-3z M20,15h2v2h-2z M24,16h3v2h-3z M11,20h2v3h-2z M15,20h3v2h-3z M20,20h2v2h-2z M24,20h3v3h-3z M12,25h3v2h-3z M17,24h2v3h-2z M21,25h2v2h-2z M25,25h2v2h-2z"/>
  </svg>`;
}

const qrCode = hasQrLib ? new QRCodeStyling({
  width: PREVIEW_SIZE,
  height: PREVIEW_SIZE,
  type: 'svg',
  data: 'https://tu-sitio-web.com',
  margin: Math.round(PREVIEW_SIZE * 0.11),
  qrOptions: { typeNumber: 0, mode: 'Byte', errorCorrectionLevel: 'M' },
  dotsOptions: { color: state.fgColor, type: state.dotStyle },
  cornersSquareOptions: { color: state.fgColor, type: state.cornerSquareStyle },
  cornersDotOptions: { color: state.fgColor, type: state.cornerDotStyle },
  backgroundOptions: { color: state.bgColor },
  imageOptions: {
    hideBackgroundDots: true,
    imageSize: state.logoSizeLinear,
    margin: state.logoMargin,
    crossOrigin: 'anonymous'
  }
}) : {
  update(opts) {
    const el = document.getElementById('qr-preview-container');
    if (el) el.innerHTML = createFallbackSvg(PREVIEW_SIZE, opts.dotsOptions.color, opts.backgroundOptions.color);
  },
  append(el) {
    if (el) el.innerHTML = createFallbackSvg(PREVIEW_SIZE, state.fgColor, state.bgColor);
  }
};

const mobileMiniQr = hasQrLib ? new QRCodeStyling({
  width: 56,
  height: 56,
  type: 'svg',
  data: 'https://tu-sitio-web.com',
  margin: 4,
  qrOptions: { errorCorrectionLevel: 'M' },
  dotsOptions: { color: state.fgColor, type: state.dotStyle },
  backgroundOptions: { color: state.bgColor }
}) : {
  update(opts) {
    const el = document.getElementById('mobile-mini-qr');
    if (el) el.innerHTML = createFallbackSvg(56, opts.dotsOptions.color, opts.backgroundOptions.color);
  },
  append(el) {
    if (el) el.innerHTML = createFallbackSvg(56, state.fgColor, state.bgColor);
  }
};

// =========================================================================
// FORMATEO DE CONTENIDO Y VALIDACIONES DE LEGIBILIDAD
// =========================================================================
function normalizeUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://tu-sitio-web.com';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return 'https://' + trimmed;
}

function escapeWifi(str) {
  return str.replace(/([\\;,:"])/g, '\\$1');
}

function buildQrPayload() {
  switch (state.activeTab) {
    case 'url':
      return normalizeUrl(document.getElementById('input-url').value);
    case 'text':
      return document.getElementById('input-text').value.trim() || 'Texto de ejemplo';
    case 'wifi': {
      const ssid = escapeWifi(document.getElementById('input-wifi-ssid').value.trim() || 'MiRedWiFi');
      const enc = document.getElementById('input-wifi-enc').value;
      const pass = enc === 'nopass' ? '' : escapeWifi(document.getElementById('input-wifi-pass').value);
      const hidden = document.getElementById('input-wifi-hidden').checked ? 'H:true;' : '';
      return `WIFI:T:${enc};S:${ssid};P:${pass};${hidden};`;
    }
    case 'vcard': {
      const first = document.getElementById('input-vcard-first').value.trim();
      const last = document.getElementById('input-vcard-last').value.trim();
      const phone = document.getElementById('input-vcard-phone').value.trim();
      const email = document.getElementById('input-vcard-email').value.trim();
      const org = document.getElementById('input-vcard-org').value.trim();
      const fullName = [first, last].filter(Boolean).join(' ') || 'Contacto';
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${last};${first};;;`, `FN:${fullName}`];
      if (org) lines.push(`ORG:${org}`);
      if (phone) lines.push(`TEL;TYPE=CELL:${phone}`);
      if (email) lines.push(`EMAIL:${email}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
    case 'phone': {
      const code = document.getElementById('input-phone-code').value;
      const rawNum = document.getElementById('input-phone-number').value.replace(/\D/g, '');
      const number = rawNum || '912345678';
      if (state.phoneMode === 'wa') {
        const msg = document.getElementById('input-wa-msg').value.trim();
        const base = `https://wa.me/${code}${number}`;
        return msg ? `${base}?text=${encodeURIComponent(msg)}` : base;
      }
      return `tel:+${code}${number}`;
    }
    default:
      return 'https://tu-sitio-web.com';
  }
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 15, g: 23, b: 42 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r, g, b].map(c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function checkContrast() {
  const warningEl = document.getElementById('contrast-warning');
  const titleEl = document.getElementById('contrast-warning-title');
  const descEl = document.getElementById('contrast-warning-desc');

  const fgLum = relativeLuminance(state.fgColor);
  const bgLum = state.bgTransparent ? 1.0 : relativeLuminance(state.bgColor);
  const isInverted = fgLum > bgLum;
  const ratio = (Math.max(fgLum, bgLum) + 0.05) / (Math.min(fgLum, bgLum) + 0.05);

  if (isInverted) {
    warningEl.classList.remove('hidden');
    titleEl.textContent = 'Código invertido detectado';
    descEl.textContent = 'El QR debe ser más oscuro que su fondo; muchos lectores móviles fallan con módulos claros.';
  } else if (ratio < 3.5) {
    warningEl.classList.remove('hidden');
    titleEl.textContent = `Contraste bajo (${ratio.toFixed(1)}:1)`;
    descEl.textContent = 'Aumenta la diferencia entre módulos y fondo para garantizar un escaneo en menos de 1 segundo.';
  } else {
    warningEl.classList.add('hidden');
  }
}

function updateEccBadge() {
  const hasLogo = Boolean(state.logoDataUrl);
  const badge = document.getElementById('ecc-badge');
  const mobileBadge = document.getElementById('mobile-ecc-badge');

  if (hasLogo) {
    badge.className = 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200';
    badge.innerHTML = '<i data-lucide="shield-check" class="w-3 h-3"></i> Corrección H (30%) · Logo';
    mobileBadge.textContent = 'Corrección H (30%) · Logo activo';
  } else {
    badge.className = 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700';
    badge.innerHTML = '<i data-lucide="shield" class="w-3 h-3 text-indigo-600"></i> Corrección M (15%)';
    mobileBadge.textContent = 'Corrección M (15%)';
  }
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function getQrOptionsForSize(sizePx, renderType = 'svg') {
  const hasLogo = Boolean(state.logoDataUrl);
  const quietMargin = Math.max(16, Math.round(sizePx * 0.11));

  return {
    width: sizePx,
    height: sizePx,
    type: renderType,
    data: buildQrPayload(),
    image: state.logoDataUrl || undefined,
    margin: quietMargin,
    qrOptions: { typeNumber: 0, mode: 'Byte', errorCorrectionLevel: hasLogo ? 'H' : 'M' },
    dotsOptions: { color: state.fgColor, type: state.dotStyle },
    cornersSquareOptions: { color: state.fgColor, type: state.cornerSquareStyle },
    cornersDotOptions: { color: state.fgColor, type: state.cornerDotStyle },
    backgroundOptions: { color: state.bgTransparent ? 'transparent' : state.bgColor },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: state.logoSizeLinear,
      margin: state.logoMargin,
      crossOrigin: 'anonymous'
    }
  };
}

function renderQrImmediate() {
  const opts = getQrOptionsForSize(PREVIEW_SIZE, 'svg');
  qrCode.update(opts);
  mobileMiniQr.update({
    data: opts.data,
    dotsOptions: opts.dotsOptions,
    backgroundOptions: opts.backgroundOptions,
    qrOptions: opts.qrOptions
  });

  const container = document.getElementById('qr-preview-container');
  if (state.bgTransparent) {
    container.classList.add('checkerboard-bg', 'p-2', 'border', 'border-slate-200');
  } else {
    container.classList.remove('checkerboard-bg', 'p-2', 'border', 'border-slate-200');
  }

  checkContrast();
  updateEccBadge();
}

function scheduleQrUpdate() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(renderQrImmediate, 150);
}

function showToast(message) {
  const toast = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = message;
  toast.classList.remove('translate-y-4', 'opacity-0');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('translate-y-4', 'opacity-0');
  }, 2800);
}

function setButtonGroupActive(selector, attr, activeValue) {
  document.querySelectorAll(selector).forEach(btn => {
    const isActive = btn.dataset[attr] === activeValue;
    btn.classList.toggle('border-indigo-600', isActive);
    btn.classList.toggle('bg-indigo-50', isActive);
    btn.classList.toggle('text-indigo-700', isActive);
    btn.classList.toggle('border-slate-200', !isActive);
    btn.classList.toggle('bg-white', !isActive);
    btn.classList.toggle('text-slate-600', !isActive);
  });
}

// =========================================================================
// EVENTOS
// =========================================================================
const tabLabels = {
  url: 'Enlace Web',
  text: 'Texto Plano',
  wifi: 'Red Wi-Fi',
  vcard: 'Contacto vCard',
  phone: 'WhatsApp / Teléfono'
};

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    state.activeTab = target;
    document.getElementById('content-type-pill').textContent = tabLabels[target];

    document.querySelectorAll('.tab-btn').forEach(b => {
      const isActive = b.dataset.tab === target;
      b.classList.toggle('bg-indigo-600', isActive);
      b.classList.toggle('text-white', isActive);
      b.classList.toggle('border-indigo-600', isActive);
      b.classList.toggle('shadow-sm', isActive);
      b.classList.toggle('bg-white', !isActive);
      b.classList.toggle('text-slate-600', !isActive);
      b.classList.toggle('border-slate-200', !isActive);
    });

    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.toggle('hidden', panel.id !== `panel-${target}`);
    });

    renderQrImmediate();
  });
});

[
  'input-url', 'input-text', 'input-wifi-ssid', 'input-wifi-pass',
  'input-vcard-first', 'input-vcard-last', 'input-vcard-phone',
  'input-vcard-email', 'input-vcard-org', 'input-phone-number', 'input-wa-msg'
].forEach(id => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (id === 'input-text') {
        document.getElementById('text-char-count').textContent = `${el.value.length} caracteres`;
      }
      scheduleQrUpdate();
    });
  }
});

['input-wifi-enc', 'input-wifi-hidden', 'input-phone-code'].forEach(id => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('change', () => {
      if (id === 'input-wifi-enc') {
        const passGroup = document.getElementById('wifi-password-group');
        passGroup.classList.toggle('opacity-50', el.value === 'nopass');
        document.getElementById('input-wifi-pass').disabled = el.value === 'nopass';
      }
      renderQrImmediate();
    });
  }
});

document.getElementById('toggle-wifi-pass').addEventListener('click', () => {
  const passInput = document.getElementById('input-wifi-pass');
  passInput.type = passInput.type === 'password' ? 'text' : 'password';
});

document.querySelectorAll('.phone-mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.phoneMode = btn.dataset.phoneMode;
    document.querySelectorAll('.phone-mode-btn').forEach(b => {
      const active = b.dataset.phoneMode === state.phoneMode;
      b.classList.toggle('bg-white', active);
      b.classList.toggle('text-indigo-600', active);
      b.classList.toggle('shadow-sm', active);
      b.classList.toggle('text-slate-600', !active);
    });
    document.getElementById('wa-message-group').classList.toggle('hidden', state.phoneMode !== 'wa');
    renderQrImmediate();
  });
});

document.querySelectorAll('.accordion-trigger').forEach(trigger => {
  trigger.addEventListener('click', () => {
    const target = document.getElementById(trigger.dataset.target);
    const icon = trigger.querySelector('[data-lucide="chevron-down"]');
    const isHidden = target.classList.contains('hidden');
    target.classList.toggle('hidden', !isHidden);
    if (icon) icon.classList.toggle('rotate-180', isHidden);
  });
});

const fgPicker = document.getElementById('input-fg-picker');
const fgHex = document.getElementById('input-fg-hex');
const bgPicker = document.getElementById('input-bg-picker');
const bgHex = document.getElementById('input-bg-hex');
const bgTransCheckbox = document.getElementById('input-bg-transparent');

fgPicker.addEventListener('input', (e) => {
  state.fgColor = e.target.value.toUpperCase();
  fgHex.value = state.fgColor;
  renderQrImmediate();
});

fgHex.addEventListener('input', (e) => {
  const val = e.target.value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
    state.fgColor = val.toUpperCase();
    fgPicker.value = state.fgColor;
    renderQrImmediate();
  }
});

bgPicker.addEventListener('input', (e) => {
  state.bgColor = e.target.value.toUpperCase();
  bgHex.value = state.bgColor;
  renderQrImmediate();
});

bgHex.addEventListener('input', (e) => {
  const val = e.target.value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
    state.bgColor = val.toUpperCase();
    bgPicker.value = state.bgColor;
    renderQrImmediate();
  }
});

bgTransCheckbox.addEventListener('change', (e) => {
  state.bgTransparent = e.target.checked;
  document.getElementById('bg-color-controls').classList.toggle('opacity-40', state.bgTransparent);
  document.getElementById('bg-color-controls').classList.toggle('pointer-events-none', state.bgTransparent);
  renderQrImmediate();
});

document.querySelectorAll('.preset-color-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.fgColor = btn.dataset.fg;
    state.bgColor = btn.dataset.bg;
    state.bgTransparent = false;
    bgTransCheckbox.checked = false;
    document.getElementById('bg-color-controls').classList.remove('opacity-40', 'pointer-events-none');
    fgPicker.value = state.fgColor;
    fgHex.value = state.fgColor;
    bgPicker.value = state.bgColor;
    bgHex.value = state.bgColor;
    renderQrImmediate();
  });
});

document.getElementById('fix-contrast-btn').addEventListener('click', () => {
  state.fgColor = '#0F172A';
  state.bgColor = '#FFFFFF';
  state.bgTransparent = false;
  bgTransCheckbox.checked = false;
  document.getElementById('bg-color-controls').classList.remove('opacity-40', 'pointer-events-none');
  fgPicker.value = state.fgColor;
  fgHex.value = state.fgColor;
  bgPicker.value = state.bgColor;
  bgHex.value = state.bgColor;
  renderQrImmediate();
  showToast('Contraste óptimo restaurado');
});

document.querySelectorAll('.dot-style-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.dotStyle = btn.dataset.dotStyle;
    setButtonGroupActive('.dot-style-btn', 'dotStyle', state.dotStyle);
    renderQrImmediate();
  });
});

document.querySelectorAll('.corner-sq-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.cornerSquareStyle = btn.dataset.cornerSquare;
    setButtonGroupActive('.corner-sq-btn', 'cornerSquare', state.cornerSquareStyle);
    renderQrImmediate();
  });
});

document.querySelectorAll('.corner-dot-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.cornerDotStyle = btn.dataset.cornerDot;
    setButtonGroupActive('.corner-dot-btn', 'cornerDot', state.cornerDotStyle);
    renderQrImmediate();
  });
});

const dropzone = document.getElementById('logo-dropzone');
const logoInput = document.getElementById('input-logo-file');

function handleLogoFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    state.logoDataUrl = ev.target.result;
    document.getElementById('logo-thumb').src = state.logoDataUrl;
    document.getElementById('logo-filename').textContent = file.name;
    document.getElementById('logo-controls').classList.remove('hidden');
    dropzone.classList.add('hidden');
    renderQrImmediate();
    showToast('Logotipo cargado · Corrección elevada a H (30%)');
  };
  reader.readAsDataURL(file);
}

dropzone.addEventListener('click', () => logoInput.click());
logoInput.addEventListener('change', (e) => handleLogoFile(e.target.files[0]));
dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('border-indigo-500', 'bg-indigo-50/40');
});
dropzone.addEventListener('dragleave', () => {
  dropzone.classList.remove('border-indigo-500', 'bg-indigo-50/40');
});
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('border-indigo-500', 'bg-indigo-50/40');
  handleLogoFile(e.dataTransfer.files[0]);
});

document.getElementById('remove-logo-btn').addEventListener('click', () => {
  state.logoDataUrl = null;
  logoInput.value = '';
  document.getElementById('logo-controls').classList.add('hidden');
  dropzone.classList.remove('hidden');
  renderQrImmediate();
});

document.getElementById('input-logo-size').addEventListener('input', (e) => {
  const val = Number(e.target.value);
  state.logoSizeLinear = val / 100;
  const approxAreaPct = Math.round(Math.pow(state.logoSizeLinear, 2) * 100);
  document.getElementById('logo-size-label').textContent = `${approxAreaPct}%`;
  renderQrImmediate();
});

document.getElementById('input-logo-margin').addEventListener('input', (e) => {
  state.logoMargin = Number(e.target.value);
  document.getElementById('logo-margin-label').textContent = `${state.logoMargin} px`;
  renderQrImmediate();
});

document.getElementById('reset-style-btn').addEventListener('click', () => {
  state.fgColor = '#0F172A';
  state.bgColor = '#FFFFFF';
  state.bgTransparent = false;
  state.dotStyle = 'square';
  state.cornerSquareStyle = 'square';
  state.cornerDotStyle = 'square';
  state.logoDataUrl = null;
  state.logoSizeLinear = 0.44;
  state.logoMargin = 6;

  fgPicker.value = state.fgColor;
  fgHex.value = state.fgColor;
  bgPicker.value = state.bgColor;
  bgHex.value = state.bgColor;
  bgTransCheckbox.checked = false;
  document.getElementById('bg-color-controls').classList.remove('opacity-40', 'pointer-events-none');
  setButtonGroupActive('.dot-style-btn', 'dotStyle', 'square');
  setButtonGroupActive('.corner-sq-btn', 'cornerSquare', 'square');
  setButtonGroupActive('.corner-dot-btn', 'cornerDot', 'square');
  document.getElementById('logo-controls').classList.add('hidden');
  dropzone.classList.remove('hidden');
  renderQrImmediate();
  showToast('Diseño restablecido');
});

document.querySelectorAll('.res-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.exportResolution = Number(btn.dataset.res);
    setButtonGroupActive('.res-btn', 'res', String(state.exportResolution));
    document.getElementById('btn-res-label').textContent = `${state.exportResolution}×${state.exportResolution}`;
  });
});

async function exportPngDownload() {
  if (!hasQrLib) return;
  const exportQr = new QRCodeStyling(getQrOptionsForSize(state.exportResolution, 'canvas'));
  await exportQr.download({ name: `codigo-qr-${state.exportResolution}px`, extension: 'png' });
  showToast(`PNG de ${state.exportResolution}×${state.exportResolution} px descargado`);
}

async function exportSvgDownload() {
  if (!hasQrLib) return;
  const exportQr = new QRCodeStyling(getQrOptionsForSize(1000, 'svg'));
  await exportQr.download({ name: 'codigo-qr-vector', extension: 'svg' });
  showToast('Archivo vectorial SVG descargado');
}

async function copyPngToClipboard() {
  if (!hasQrLib) return;
  try {
    const exportQr = new QRCodeStyling(getQrOptionsForSize(1000, 'canvas'));
    const blob = await exportQr.getRawData('png');
    if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('Imagen PNG copiada al portapapeles');
      return;
    }
    throw new Error('ClipboardItem no soportado');
  } catch (err) {
    showToast('Tu navegador restringe copiar imágenes; usa Descargar PNG');
  }
}

document.getElementById('download-png-btn').addEventListener('click', exportPngDownload);
document.getElementById('mobile-download-btn').addEventListener('click', exportPngDownload);
document.getElementById('download-svg-btn').addEventListener('click', exportSvgDownload);
document.getElementById('copy-png-btn').addEventListener('click', copyPngToClipboard);
document.getElementById('mobile-copy-btn').addEventListener('click', copyPngToClipboard);

document.getElementById('toggle-ads-btn').addEventListener('click', () => {
  state.showAds = !state.showAds;
  ['ad-slot-top', 'ad-slot-sidebar', 'ad-slot-bottom'].forEach(id => {
    document.getElementById(id).classList.toggle('hidden', !state.showAds);
  });
  document.getElementById('ads-status-label').textContent = state.showAds ? 'Visible' : 'Oculto';
});

window.addEventListener('DOMContentLoaded', () => {
  if (typeof lucide !== 'undefined') lucide.createIcons();
  qrCode.append(document.getElementById('qr-preview-container'));
  mobileMiniQr.append(document.getElementById('mobile-mini-qr'));
  renderQrImmediate();
});
