// Arte do protótipo, toda em SVG desenhado no código (sem arquivos de imagem).
const svg = (vb, corpo, extra = '') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"${extra}>${corpo}</svg>`;
const uri = (s) => 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")';
function semente(n) { let x = (n * 9301 + 49297) % 233280; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }

// ---------- símbolos (24 × 24, desenhados com currentColor) ----------
export const GLIFOS = {
  insetos: '<g fill="currentColor"><circle cx="12" cy="5.5" r="2.6"/><ellipse cx="12" cy="11" rx="2" ry="2.6"/><ellipse cx="12" cy="17.5" rx="3.2" ry="4"/></g><path d="M10.2 10 5 7M13.8 10 19 7M10 11.5H4M14 11.5h6M10.2 13 5 16.5M13.8 13l5.2 3.5M11 3.4 9 1M13 3.4 15 1" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  crustaceos: '<g fill="currentColor"><ellipse cx="12" cy="14.5" rx="6.5" ry="4.3"/><path d="M2.2 6.8a3 3 0 0 1 5.4-1.6L5.6 7.4l2.6.6A3 3 0 0 1 2.2 6.8zM21.8 6.8a3 3 0 0 0-5.4-1.6l2 2.2-2.6.6a3 3 0 0 0 6 -1.2z"/><circle cx="10" cy="9" r="1.2"/><circle cx="14" cy="9" r="1.2"/></g><path d="M7 11.5 5.5 8.5M17 11.5l1.5-3M6.5 16 2.5 18M6.8 18 3.8 21M17.5 16l4 2M17.2 18l3 3" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
  larva: '<g fill="currentColor"><circle cx="5" cy="15" r="3.4"/><circle cx="9.5" cy="12.5" r="3.2"/><circle cx="14" cy="11.5" r="2.9"/><circle cx="18" cy="12.5" r="2.5"/></g><circle cx="4" cy="14" r=".9" fill="#fff"/>',
  vespa: '<g fill="currentColor"><circle cx="5" cy="12" r="2.4"/><ellipse cx="9.5" cy="12" rx="2.4" ry="2"/><path d="M12 12c0-3 3.5-4 7-2 2 1 2 3 0 4-3.5 2-7 1-7-2z"/><path d="M20.5 12 23 12.6 20.5 13z"/></g><g fill="currentColor" opacity=".55"><ellipse cx="9" cy="6.5" rx="4" ry="2.2" transform="rotate(-25 9 6.5)"/><ellipse cx="11.5" cy="6.8" rx="3.2" ry="1.8" transform="rotate(20 11.5 6.8)"/></g><path d="M15 9.6v4.8M17.5 9.8v4.4" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>',
  guarda: '<path d="M12 2 20 5v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="currentColor"/><path d="M12 19V9M12 13l-3.5-3.5M12 11l3.5-3.5M8.5 9.5V7M15.5 7.5V5.5" stroke="#000" stroke-opacity=".35" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  tamarutaca: '<g fill="currentColor"><path d="M3 17c2-7 8-11 15-10l1 2.5c-6 0-10 3-12.5 8.5z"/><circle cx="19" cy="6.5" r="1.4"/><circle cx="21.5" cy="7.5" r="1.1"/><circle cx="8" cy="19.5" r="2.6"/></g><path d="M9.5 17.5 12 14M6 14l1.5 2M9 11l1.5 2M12.5 9l1 2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  aracnideos: '<g fill="currentColor"><circle cx="12" cy="9" r="3"/><ellipse cx="12" cy="15.5" rx="4" ry="4.8"/></g><path d="M9.5 8 5 3.5 2.5 5M14.5 8 19 3.5l2.5 1.5M9 10.5 3.5 9 1.5 11M15 10.5l5.5-1.5 2 2M9 13 3.5 15 2 18.5M15 13l5.5 2 1.5 3.5M9.5 15.5 5 20l-1 3M14.5 15.5 19 20l1 3" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
  tecela: '<g fill="currentColor"><circle cx="12" cy="13" r="2.4"/><ellipse cx="12" cy="17.5" rx="3" ry="3.4"/></g><path d="M12 10.5V1M10 12.5 5 9M14 12.5l5-3.5M10 15 4.5 16M14 15l5.5 1M10.5 18 7 22M13.5 18l3.5 4" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M3 3h18M5 1l14 6M19 1 5 7" stroke="currentColor" stroke-width=".8" opacity=".6"/>',
  escorpiao: '<g fill="currentColor"><ellipse cx="9" cy="15" rx="4.5" ry="3.2"/><circle cx="14.5" cy="13" r="1.8"/><circle cx="17" cy="10.5" r="1.6"/><circle cx="18.5" cy="7.5" r="1.5"/><path d="M18 5.8c1.5-2 4-1.5 4 .5l-2.5 1z"/><path d="M5 13.5 1.5 10.5l1.8-.5L1.8 8l3.2 2.5zM5.5 17 2 19.5l.5-2.2-1.8-.8 3.3-1z"/></g><path d="M7 18l-1 3.5M9.5 18.2v3.5M12 17.5l1 3.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
  mamiferos: '<g fill="currentColor"><ellipse cx="12" cy="15.5" rx="5" ry="4.5"/><ellipse cx="5.5" cy="9" rx="2.2" ry="2.8" transform="rotate(-20 5.5 9)"/><ellipse cx="10" cy="5.5" rx="2.2" ry="2.8" transform="rotate(-5 10 5.5)"/><ellipse cx="14.5" cy="5.5" rx="2.2" ry="2.8" transform="rotate(5 14.5 5.5)"/><ellipse cx="19" cy="9" rx="2.2" ry="2.8" transform="rotate(20 19 9)"/></g>',
  lobo: '<path d="M4 3l4 5h8l4-5 1 9-3 4-6 6-6-6-3-4z" fill="currentColor"/><circle cx="9" cy="12" r="1.2" fill="#000" opacity=".45"/><circle cx="15" cy="12" r="1.2" fill="#000" opacity=".45"/><path d="M10.5 17h3l-1.5 1.5z" fill="#000" opacity=".45"/>',
  elefante: '<g fill="currentColor"><ellipse cx="12" cy="10" rx="6" ry="5.5"/><path d="M4 6c-3 2-3 8 1 10l2-6zM20 6c3 2 3 8-1 10l-2-6z"/><path d="M10.5 14h3v5c0 2 2 2 2 3.5h-2.5c-1.5 0-2.5-1-2.5-3z"/></g><path d="M9 15.5 7 18M15 15.5 17 18" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".9"/><circle cx="9.5" cy="9" r=".9" fill="#000" opacity=".45"/><circle cx="14.5" cy="9" r=".9" fill="#000" opacity=".45"/>',
  repteis: '<g fill="currentColor"><path d="M12 2c2 0 3 2 3 4l-1 3c3 1 5 4 5 7 0 4-3 6-7 6s-7-2-7-6c0-3 2-6 5-7L9 6c0-2 1-4 3-4z"/></g><path d="M6 11 2 9M18 11l4-2M6 18l-4 2M18 18l4 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="10.5" cy="4.5" r=".9" fill="#000" opacity=".45"/><circle cx="13.5" cy="4.5" r=".9" fill="#000" opacity=".45"/><path d="M12 12v8M9.5 14h5M9.5 17h5" stroke="#000" stroke-width=".9" opacity=".35"/>',
  crocodilo: '<path d="M1 13c4-3 9-4 15-3l6 1-2 2h-3l-1 2c-5 1-10 1-15-2z" fill="currentColor"/><path d="M14 11l1 1.5 1-1.5 1 1.5 1-1.5" stroke="#000" stroke-width=".9" fill="none" opacity=".45"/><circle cx="12" cy="10.2" r=".9" fill="#000" opacity=".5"/><path d="M4 14l-1 4M8 15l-.5 4M11 15l.5 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  tartus: '<path d="M3 15c0-5 4-8 9-8s9 3 9 8z" fill="currentColor"/><path d="M8 9l2 6M16 9l-2 6M12 7v8M5 12h14" stroke="#000" stroke-width="1" opacity=".35"/><circle cx="21" cy="13" r="2" fill="currentColor"/><path d="M5 15l-1 3M19 15l1 3M10 15v3M14 15v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  anfibios: '<g fill="currentColor"><ellipse cx="12" cy="14" rx="7" ry="5.5"/><circle cx="8" cy="7.5" r="3"/><circle cx="16" cy="7.5" r="3"/></g><circle cx="8" cy="7.5" r="1.3" fill="#000" opacity=".5"/><circle cx="16" cy="7.5" r="1.3" fill="#000" opacity=".5"/><path d="M8 15c2 2 6 2 8 0" stroke="#000" stroke-width="1" fill="none" opacity=".4"/><path d="M5 18l-3 3M19 18l3 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  girino: '<ellipse cx="9" cy="12" rx="5" ry="4.2" fill="currentColor"/><path d="M13.5 12c3-3 5-1 8-4-1 4-3 6-8 5" fill="currentColor"/><circle cx="7.5" cy="10.8" r="1" fill="#000" opacity=".5"/>',
  assassino: '<g fill="currentColor"><ellipse cx="12" cy="14" rx="6" ry="4.5"/><circle cx="9" cy="9" r="2.4"/><circle cx="15" cy="9" r="2.4"/></g><path d="M4 6l16 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18 4l3 3-2 2-3-3z" fill="currentColor"/>',
  peixes: '<path d="M2 12c4-6 11-6 15 0-4 6-11 6-15 0z" fill="currentColor"/><path d="M17 12l5-4v8z" fill="currentColor"/><circle cx="7" cy="11" r="1.1" fill="#000" opacity=".5"/><path d="M10 8c1 2 1 6 0 8" stroke="#000" stroke-width=".9" fill="none" opacity=".35"/>',
  tubarao: '<path d="M1 14c5-4 12-5 18-2l3-1-1 3 1 3-3-1c-6 2-12 2-18-2z" fill="currentColor"/><path d="M10 10l3-6 2 6z" fill="currentColor"/><circle cx="5" cy="13" r=".9" fill="#000" opacity=".5"/><path d="M3 15.5l3-.5" stroke="#000" stroke-width=".9" opacity=".45"/>',
  poraque: '<path d="M2 14c3-3 5 1 8-2s5 1 8-2 3-1 4 0c-2 2-3 4-6 4s-5-2-8 1-4 1-6-1z" fill="currentColor"/><path d="M13 2l-3 6h3l-3 6" stroke="#f2c94c" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
  moluscos: '<path d="M12 3c5 0 9 4 9 9 0 3-2 6-5 6H8c-3 0-5-3-5-6 0-5 4-9 9-9z" fill="currentColor"/><path d="M12 6c3 0 5 2 5 5s-2 4-5 4-4-2-4-4 2-3 4-3 2 1 2 2" stroke="#000" stroke-width="1.1" fill="none" opacity=".4"/><path d="M5 18c-1 2 0 4 2 4M9 18c0 2 0 4 1 4M15 18c0 2 0 4-1 4M19 18c1 2 0 4-2 4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  polvo: '<path d="M12 2c4 0 7 3 7 7 0 3-2 5-3 5H8c-1 0-3-2-3-5 0-4 3-7 7-7z" fill="currentColor"/><path d="M6 14c-2 3-3 5-1 7M9 14c-1 3-1 6 1 8M12 14v8M15 14c1 3 1 6-1 8M18 14c2 3 3 5 1 7" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="9.5" cy="8.5" r="1" fill="#000" opacity=".5"/><circle cx="14.5" cy="8.5" r="1" fill="#000" opacity=".5"/>',
  kraken: '<path d="M12 1c3 0 5 3 5 6 0 2-1 4-2 5H9c-1-1-2-3-2-5 0-3 2-6 5-6z" fill="currentColor"/><path d="M8 12C4 13 2 17 4 21M10 12c-2 3-2 6 0 10M14 12c2 3 2 6 0 10M16 12c4 1 6 5 4 9" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="10" cy="6" r="1.1" fill="#f2c94c"/><circle cx="14" cy="6" r="1.1" fill="#f2c94c"/>',
  aves: '<path d="M2 10c4-1 7 0 10 3 3-3 6-4 10-3-3 1-5 3-6 6l-4 3-4-3C7 13 5 11 2 10z" fill="currentColor"/><circle cx="12" cy="8" r="2.4" fill="currentColor"/><path d="M14 8l2 .8-2 .6z" fill="#f2c94c"/>',
  arara: '<path d="M12 3c3 0 5 2 5 5v6l-3 8-2-6-2 6-3-8V8c0-3 2-5 5-5z" fill="currentColor"/><path d="M15 7c2 0 3 1 3 3l-2-1z" fill="#f2c94c"/><circle cx="13" cy="7" r=".9" fill="#000" opacity=".5"/><path d="M8 12c-3 1-5 4-5 7 2-2 4-3 5-4" fill="currentColor" opacity=".7"/>',
  condor: '<path d="M1 11c5-3 8-2 11 1 3-3 6-4 11-1-3 0-5 2-7 4l-4 4-4-4c-2-2-4-4-7-4z" fill="currentColor"/><circle cx="12" cy="9" r="2.2" fill="currentColor"/><path d="M10 11h4" stroke="#fff" stroke-width="1.4" opacity=".8"/>',
  humanos: '<circle cx="12" cy="5" r="3" fill="currentColor"/><path d="M6 22v-7c0-3 3-5 6-5s6 2 6 5v7h-3v-5h-6v5z" fill="currentColor"/><path d="M9 14h6" stroke="#000" stroke-width="1" opacity=".35"/>',
  droide: '<rect x="6" y="4" width="12" height="9" rx="2" fill="currentColor"/><circle cx="10" cy="8.5" r="1.4" fill="#000" opacity=".5"/><circle cx="14" cy="8.5" r="1.4" fill="#000" opacity=".5"/><path d="M12 1v3M8 13v4h8v-4M8 17l-2 5M16 17l2 5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  mecha: '<rect x="7" y="2" width="10" height="7" rx="1.5" fill="currentColor"/><rect x="5" y="9" width="14" height="7" rx="1" fill="currentColor"/><path d="M8 16l-1 6h3l1-6M16 16l1 6h-3l-1-6M5 11H1M19 11h4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="9" y="4" width="6" height="2" fill="#f2c94c"/>',
  mutantes: '<circle cx="12" cy="12" r="3.2" fill="currentColor"/><path d="M12 8.5c-1.5-3-1-6 0-7 1 1 1.5 4 0 7zM15 13.8c3.3.6 5.6 2.6 5.6 4-1.4.4-4.4-.6-5.6-4zM9 13.8c-3.3.6-5.6 2.6-5.6 4 1.4.4 4.4-.6 5.6-4z" fill="currentColor"/><path d="M12 9a3 3 0 0 1 3 4.9M9 13.9A3 3 0 0 1 12 9" stroke="currentColor" stroke-width="3" fill="none" opacity=".35"/>',
  hibrido: '<ellipse cx="12" cy="14" rx="4.5" ry="5.5" fill="currentColor"/><circle cx="12" cy="6.5" r="3" fill="currentColor"/><path d="M8 12C4 9 2 10 1 13c3 0 5 1 7 2zM16 12c4-3 6-2 7 1-3 0-5 1-7 2z" fill="currentColor" opacity=".75"/><circle cx="11" cy="6" r=".8" fill="#000" opacity=".5"/><circle cx="13.5" cy="6.5" r="1.1" fill="#000" opacity=".5"/>',
  colosso: '<path d="M7 3h10l2 6-2 3 2 10H5l2-10-2-3z" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="#b6f070"/><circle cx="14.5" cy="7" r="1.2" fill="#b6f070"/><path d="M8 14h8M9 17h6" stroke="#000" stroke-width="1" opacity=".35"/><path d="M5 9 1 13M19 9l4 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  rebelde: '<path d="M5 2v20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6 3h13l-2.5 3.5L19 8l-3 1 2 3H6z" fill="currentColor"/>',
  chefe: '<path d="M3 18 2 7l5.5 4.5L12 3l4.5 8.5L22 7l-1 11z" fill="currentColor"/><rect x="3" y="19.2" width="18" height="2.6" rx="1" fill="currentColor"/>',
};
const GLIFO_UNIDADE = { larva: 'larva', vespa: 'vespa', guarda: 'guarda', tamarutaca: 'tamarutaca', tecela: 'tecela', escorpiao: 'escorpiao', lobo: 'lobo', elefante: 'elefante', crocodilo: 'crocodilo', tartus: 'tartus', girino: 'girino', assassino: 'assassino', tubarao: 'tubarao', poraque: 'poraque', polvo: 'polvo', kraken: 'kraken', arara: 'arara', condor: 'condor', droide: 'droide', mecha: 'mecha', hibrido: 'hibrido', colosso: 'colosso', rebelde: 'rebelde', chefe: 'chefe' };
const COMUM = { recruta: 1, guerreiro: 2, campeao: 3 };

// conteúdo da ficha de uma unidade: símbolo da nação + marcas do tipo
export function ficha(tipo, dono) {
  const g = GLIFOS[GLIFO_UNIDADE[tipo]] || GLIFOS[dono] || GLIFOS.rebelde;
  const n = COMUM[tipo] || 0;
  const marcas = Array.from({ length: n }, (_, i) => `<rect x="${12 - n * 2.6 + i * 5.2 + .6}" y="20.4" width="4" height="2.6" rx="1" fill="currentColor"/>`).join('');
  return svg('0 0 24 24', n ? `<g transform="translate(3 .6) scale(.75)">${g}</g>${marcas}` : `<g transform="translate(1.8 1.8) scale(.85)">${g}</g>`);
}

export const folha = (cheia) => svg('0 0 16 16', `<path d="M2 14C2 6 7 2 14 2c0 7-4 12-12 12z" fill="${cheia ? '#5fa33f' : 'rgba(255,255,255,.55)'}" stroke="#2f6a1f" stroke-width="1.3"/><path d="M3.5 12.5 11 5" stroke="${cheia ? '#cfe8b0' : '#2f6a1f'}" stroke-width="1" stroke-linecap="round"/>`);

export const ICONES = {
  colher: svg('0 0 24 24', '<path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" fill="#5fa33f"/><path d="M5 19 15 9" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>'),
  recrutar: svg('0 0 24 24', '<path d="M6 2v20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 3h12l-3 4 3 4H7z" fill="#8f3f1e"/>'),
  marchar: svg('0 0 24 24', '<g fill="currentColor"><ellipse cx="7" cy="15" rx="2.6" ry="4"/><circle cx="5.5" cy="9.2" r="1.1"/><circle cx="7.4" cy="8.6" r="1"/><circle cx="9.2" cy="9.4" r="1"/><ellipse cx="16" cy="9" rx="2.6" ry="4"/><circle cx="14.5" cy="3.2" r="1.1"/><circle cx="16.4" cy="2.6" r="1"/><circle cx="18.2" cy="3.4" r="1"/></g>'),
  evoluir: svg('0 0 24 24', '<path d="M12 21V9" stroke="#5fa33f" stroke-width="2" stroke-linecap="round"/><path d="M12 13c-4 0-7-2-7-6 4 0 7 2 7 6zM12 10c0-4 3-7 7-7 0 4-3 7-7 7z" fill="#5fa33f"/><path d="M8 21h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  batalha: svg('0 0 24 24', '<path d="M4 3l9 9M20 3l-9 9M3 6l3-3M21 6l-3-3M7 14l-3 3 3 3 3-3M17 14l3 3-3 3-3-3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>'),
};
export const icone = (nome) => ICONES[nome] || '';
export const glifo = (nome) => svg('0 0 24 24', GLIFOS[nome] || '');

export const ESTACAO = [
  svg('0 0 24 24', '<g fill="#e889a8">' + [0, 72, 144, 216, 288].map((a) => `<ellipse cx="12" cy="6" rx="3.2" ry="4.4" transform="rotate(${a} 12 12)"/>`).join('') + '</g><circle cx="12" cy="12" r="3" fill="#f2c94c"/>'),
  svg('0 0 24 24', '<circle cx="12" cy="12" r="5" fill="#f2b33d"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M12 1.5v3.5" stroke="#f2b33d" stroke-width="2" stroke-linecap="round" transform="rotate(${a} 12 12)"/>`).join('')),
  svg('0 0 24 24', '<path d="M12 2c4 3 7 6 7 11a7 7 0 0 1-14 0c0-5 3-8 7-11z" fill="#c8662b"/><path d="M12 22V7M12 12l-3-2.5M12 15.5l3.5-3" stroke="#7a3510" stroke-width="1.3" fill="none" stroke-linecap="round"/>'),
  svg('0 0 24 24', '<g stroke="#8fc4e8" stroke-width="2" stroke-linecap="round">' + [0, 60, 120].map((a) => `<g transform="rotate(${a} 12 12)"><path d="M12 2v20M9 4.5l3 3 3-3M9 19.5l3-3 3 3"/></g>`).join('') + '</g>'),
];

// ---------- terrenos (fundo de cada hexágono, 196 × 170) ----------
const HEX = '49,0 147,0 196,85 147,170 49,170 0,85';
const BASE = { floresta: ['#b6d29c', '#93b878'], agua: ['#b4d6e6', '#86b6cf'], deserto: ['#f0dba6', '#dfc07c'], ruina: ['#cfc8bb', '#aaa293'], cidade: ['#d9c7e3', '#b9a1c9'] };
function pontos(r, n, evitarCentro) {
  const p = [];
  for (let t = 0; p.length < n && t < 400; t++) {
    const x = 14 + r() * 168; const y = 14 + r() * 142;
    const dentro = Math.abs(x - 98) / 98 + Math.abs(y - 85) / 170 < 0.92 && Math.abs(y - 85) < 78;
    if (!dentro) continue;
    if (evitarCentro && Math.abs(x - 98) < 44 && y > 52 && y < 128) continue; // deixa o miolo livre para as fichas
    if (p.some((q) => Math.hypot(q[0] - x, q[1] - y) < 22)) continue;
    p.push([x, y]);
  }
  return p;
}
const DECOR = {
  floresta: (r) => pontos(r, 11, true).map(([x, y]) => { const s = 0.7 + r() * 0.6; const c = r() < 0.5 ? '#5d8a44' : '#4c7a3a';
    return r() < 0.55 ? `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1.5" y="4" width="3" height="6" fill="#6b4a2b"/><path d="M0-11 9 5H-9z" fill="${c}"/><path d="M0-15 7-2H-7z" fill="${c}"/></g>`
      : `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1.5" y="3" width="3" height="7" fill="#6b4a2b"/><circle cy="-1" r="8" fill="${c}"/><circle cx="-4" cy="-4" r="3" fill="#fff" opacity=".12"/></g>`; }).join(''),
  agua: (r) => pontos(r, 12, false).map(([x, y]) => `<path d="M${x - 12} ${y}q6-5 12 0t12 0" stroke="#fff" stroke-opacity="${0.35 + r() * 0.3}" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('')
    + pontos(r, 2, true).map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-6 4c-2-6 2-10 6-12M0 4c0-5 2-8 5-10M3 4c2-4 5-5 7-5" stroke="#3d7a4d" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".6"/></g>`).join(''),
  deserto: (r) => [30, 58, 112, 140].map((y) => `<path d="M10 ${y}q${30 + r() * 20}-${10 + r() * 6} ${70 + r() * 20} 0t${70 + r() * 30} 0" stroke="#c49a52" stroke-opacity=".55" stroke-width="2" fill="none"/>`).join('')
    + pontos(r, 3, true).map(([x, y]) => `<g transform="translate(${x} ${y})" fill="#7f9a52" opacity=".85"><rect x="-2" y="-10" width="4" height="16" rx="2"/><path d="M-2-2h-4v-5" stroke="#7f9a52" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M2 0h4v-6" stroke="#7f9a52" stroke-width="3" fill="none" stroke-linecap="round"/></g>`).join(''),
  ruina: (r) => pontos(r, 8, true).map(([x, y]) => { const a = Math.round(r() * 40 - 20);
    return r() < 0.5 ? `<g transform="translate(${x} ${y}) rotate(${a})" fill="#8a8273"><rect x="-4" y="-12" width="8" height="${12 + r() * 8}"/><rect x="-6" y="-14" width="12" height="3"/></g>`
      : `<g transform="translate(${x} ${y}) rotate(${a})" fill="#958d7e"><rect x="-8" y="-3" width="10" height="6"/><rect x="3" y="-1" width="6" height="5"/><rect x="-3" y="-8" width="6" height="5"/></g>`; }).join('')
    + `<path d="M${40 + r() * 30} 20l8 18-6 10 10 16M${120 + r() * 30} 110l-6 14 8 8-4 14" stroke="#6f685c" stroke-width="1.4" fill="none" opacity=".6"/>`,
  cidade: (r) => { let out = ''; [[20, 128], [118, 128], [26, 54], [116, 50]].forEach(([x0, base]) => { let x = x0;
      for (let i = 0; i < 4; i++) { const w = 9 + r() * 6; const h = 12 + r() * 22; out += `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="${r() < 0.5 ? '#8e76a3' : '#a28cb5'}"/>`;
        for (let jy = base - h + 3; jy < base - 4; jy += 6) out += `<rect x="${x + 2.5}" y="${jy}" width="2.2" height="2.2" fill="#f6e7a3" opacity="${r() < 0.6 ? 0.9 : 0.25}"/>`; x += w + 1; } }); return out; },
};
export function fundoTerreno(terreno, id) {
  const [c1, c2] = BASE[terreno] || BASE.ruina; const r = semente(id * 7 + 3);
  const s = svg('0 0 196 170', `<defs><radialGradient id="g" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs>
    <polygon points="${HEX}" fill="url(#g)"/><g opacity=".75">${(DECOR[terreno] || (() => ''))(r)}</g>
    <polygon points="${HEX}" fill="none" stroke="#1f1b16" stroke-opacity=".45" stroke-width="5"/>`, ' width="196" height="170"');
  return uri(s);
}
export function fundoCapital(dono, cor, terreno, id) {
  const r = semente(id * 11 + 5);
  const ameias = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; return `<rect x="${98 + Math.cos(a) * 62 - 3}" y="${85 + Math.sin(a) * 54 - 3}" width="6" height="6" fill="${cor}"/>`; }).join('');
  const s = svg('0 0 196 170', `<defs><radialGradient id="g" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#3a3229"/><stop offset="1" stop-color="#14110d"/></radialGradient></defs>
    <polygon points="${HEX}" fill="url(#g)"/><g opacity=".22">${(DECOR[terreno] || (() => ''))(r)}</g>
    <ellipse cx="98" cy="85" rx="62" ry="54" fill="none" stroke="${cor}" stroke-width="4" opacity=".9"/>${ameias}
    <g transform="translate(62 50) scale(3)" color="${cor}" opacity=".35">${GLIFOS[dono] || ''}</g>
    <polygon points="${HEX}" fill="none" stroke="${cor}" stroke-width="7"/>`, ' width="196" height="170"');
  return uri(s);
}

// ---------- ilustrações das cartas de batalha (160 × 64) ----------
const g = (nome, x, y, s, cor = '#fff', op = 1) => `<g transform="translate(${x} ${y}) scale(${s})" color="${cor}" opacity="${op}">${GLIFOS[nome]}</g>`;
const ondas = (y, op = 0.7) => [0, 40, 80, 120].map((x) => `<path d="M${x} ${y}q10-8 20 0t20 0" stroke="#fff" stroke-opacity="${op}" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('');
const teiaC = (cx, cy, r) => { let s = ''; for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; s += `<path d="M${cx} ${cy}L${cx + Math.cos(t) * r} ${cy + Math.sin(t) * r}" stroke="#fff" stroke-width="1.2" opacity=".85"/>`; } [0.35, 0.65, 0.95].forEach((f) => { s += `<polygon points="${Array.from({ length: 8 }, (_, k) => { const t = (k / 8) * Math.PI * 2; return `${cx + Math.cos(t) * r * f},${cy + Math.sin(t) * r * f}`; }).join(' ')}" fill="none" stroke="#fff" stroke-width="1" opacity=".8"/>`; }); return s; };
export const marcaTeia = (cor) => svg('0 0 40 40', `<circle cx="20" cy="20" r="19" fill="${cor}" opacity=".85"/>` + teiaC(20, 20, 16));
const caveira = (x, y) => `<g transform="translate(${x - 12} ${y - 14})"><path d="M12 0C5 0 0 5 0 12c0 4 2 7 5 8v6h14v-6c3-1 5-4 5-8 0-7-5-12-12-12z" fill="#e8e0d0"/><circle cx="7.5" cy="12" r="3" fill="#1f1b16"/><circle cx="16.5" cy="12" r="3" fill="#1f1b16"/><path d="M9 26v-4M12 26v-4M15 26v-4" stroke="#1f1b16" stroke-width="1.4"/></g>`;
export const marcaMaldicao = () => svg('0 0 40 40', '<circle cx="20" cy="20" r="19" fill="#3a1f0f" opacity=".85"/>' + caveira(20, 21));
const coral = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#ffb199" stroke-width="3" fill="none" stroke-linecap="round"><path d="M0 0v-22M0-10l-8-8M0-14l7-7M-8-18v-6M7-21v-5"/></g>`;
const folhaC = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 14C0 6 5 2 12 2c0 7-4 12-12 12z" fill="#7fd05a"/><path d="M1.5 12.5 9 5" stroke="#d8f5c4" stroke-width="1" stroke-linecap="round"/></g>`;
const estrela = (x, y, r, cor) => `<polygon points="${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const rr = i % 2 ? r * 0.45 : r; return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`; }).join(' ')}" fill="${cor}"/>`;
const CENAS = {
  i1: () => [40, 70, 100].map((x, i) => `<ellipse cx="${x}" cy="38" rx="11" ry="14" fill="#fff8e6"/>${i === 2 ? '<path d="M89 30l4 4 3-4 4 5 3-4 5 4" stroke="#5c6b1c" stroke-width="2" fill="none"/>' : ''}`).join('') + g('larva', 106, 26, 1.2, '#f4f0c8'),
  i2: () => [[20, 10], [50, 30], [76, 6], [100, 28], [126, 10], [36, 38], [116, 38], [64, 40]].map(([x, y]) => g('insetos', x, y, 0.8, '#fff', 0.9)).join(''),
  i3: () => folhaC(66, 18, 2.2) + '<path d="M30 10c25 0 40 12 44 22-12-6-28-6-40 4M130 10c-25 0-40 12-44 22 12-6 28-6 40 4" fill="#fff" opacity=".9"/>',
  i4: () => g('vespa', 40, 8, 2, '#fff') + [[112, 40], [124, 50], [136, 38]].map(([x, y]) => `<path d="M${x} ${y - 8}c4 5 5 8 0 10-5-2-4-5 0-10z" fill="#b6f070"/>`).join(''),
  i5: () => '<path d="M0 64c20-30 50-50 90-46 30 3 50 20 70 10v36z" fill="#fff" opacity=".25"/>' + [[34, 34], [58, 22], [82, 16], [106, 18], [130, 24]].map(([x, y]) => g('insetos', x, y, 0.75, '#fff')).join(''),
  c1: () => ondas(20, 0.5) + ondas(36, 0.8) + ondas(52, 1) + g('crustaceos', 68, 4, 1, '#fff', 0.9),
  c2: () => [0, 1, 2].map((row) => [0, 1, 2, 3, 4, 5].map((c) => `<rect x="${22 + c * 20 + (row % 2) * 10}" y="${30 + row * 11}" width="18" height="9" rx="2" fill="#fff" opacity=".85"/>`).join('')).join('') + coral(40, 30, 0.8) + coral(118, 30, 0.9),
  c3: () => coral(56, 58, 1.6) + coral(100, 60, 1.3) + folhaC(70, 10, 1.6),
  c4: () => `<g transform="translate(40 4) scale(2.4)" color="#fff"><path d="M2.2 6.8a3 3 0 0 1 5.4-1.6L5.6 7.4l2.6.6A3 3 0 0 1 2.2 6.8z" fill="currentColor"/></g><g transform="translate(118 6) scale(-2.4 2.4)" color="#fff"><path d="M2.2 6.8a3 3 0 0 1 5.4-1.6L5.6 7.4l2.6.6A3 3 0 0 1 2.2 6.8z" fill="currentColor"/></g>` + estrela(80, 30, 9, '#f2c94c'),
  c5: () => estrela(112, 26, 20, '#f2c94c') + g('tamarutaca', 28, 6, 2.1, '#fff'),
  a1: () => '<path d="M0 64c14-18 34-24 52-20 12-14 36-14 48-2 18-10 42-4 60 8v14z" fill="#1f1b16" opacity=".7"/>' + [[54, 30], [104, 24]].map(([x, y]) => `<g fill="#f2c94c">${[0, 6, 12, 18].map((dx) => `<circle cx="${x + dx}" cy="${y + (dx % 12 ? 2 : 0)}" r="2"/>`).join('')}</g>`).join('') + teiaC(130, 16, 14),
  a2: () => '<path d="M80 0v40" stroke="#fff" stroke-width="1.5"/>' + g('aracnideos', 68, 34, 1, '#fff') + '<path d="M40 60c10-10 20-10 30 0M90 60c10-10 20-10 30 0" stroke="#fff" stroke-width="2" fill="none" stroke-dasharray="3 3"/>',
  a3: () => teiaC(80, 32, 30) + g('insetos', 70, 22, 0.85, '#f4d9ef', 0.9),
  a4: () => [0, 1, 2].map((i) => `<ellipse cx="44" cy="${48 - i * 7}" rx="12" ry="4.5" fill="#f2c94c" stroke="#a8801f"/>`).join('') + g('aracnideos', 92, 14, 1.4, '#fff'),
  a5: () => '<circle cx="118" cy="22" r="16" fill="#f6f0d0"/><circle cx="112" cy="18" r="3" fill="#e0d6a8"/><circle cx="124" cy="28" r="2" fill="#e0d6a8"/>' + teiaC(46, 30, 24) + g('aracnideos', 36, 22, 0.8, '#fff'),
  m1: () => '<path d="M0 64c10-6 30-10 50-8 30 3 70 2 110-4v12z" fill="#fff" opacity=".15"/>' + [[18, 30], [46, 24], [74, 32], [102, 26], [130, 30]].map(([x, y]) => g('mamiferos', x, y, 0.9, '#fff', 0.85)).join('') + '<path d="M10 58h140" stroke="#fff" stroke-width="2" stroke-dasharray="6 6" opacity=".5"/>',
  m2: () => '<circle cx="118" cy="20" r="14" fill="#f6f0d0"/>' + g('lobo', 40, 14, 1.6, '#fff') + [8, 16, 24].map((r) => `<path d="M${80 + r * 0.3} ${30 - r}a${r} ${r} 0 0 1 0 ${r * 2}" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>`).join(''),
  m3: () => g('mamiferos', 26, 16, 1.4, '#fff') + estrela(110, 32, 18, '#f2c94c') + '<path d="M60 32h30M62 22l26-6M62 42l26 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  m4: () => '<path d="M30 14l10 30 10-30M60 14l10 30 10-30M90 14l10 30 10-30" fill="#fff" opacity=".9"/><path d="M40 50l10-14 10 14M70 50l10-14 10 14M100 50l10-14 10 14" fill="#fff" opacity=".6"/>',
  m5: () => estrela(80, 32, 28, '#c8662b') + g('mamiferos', 62, 14, 1.5, '#fff'),
  e1: () => '<circle cx="110" cy="22" r="14" fill="#f2b33d"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map((t) => `<path d="M110 0v5" transform="rotate(${t} 110 22)" stroke="#f2b33d" stroke-width="3" stroke-linecap="round"/>`).join('') + '<path d="M0 64c20-14 40-18 70-14 30 4 60 2 90-6v20z" fill="#e8cf95" opacity=".5"/>' + g('repteis', 30, 18, 1.3, '#fff'),
  e2: () => [20, 50, 80, 110, 140].map((x, i) => `<path d="M${x - 14} 64l14-${30 + (i % 2) * 10} 14 ${30 + (i % 2) * 10}z" fill="#5d8a44" opacity=".8"/>`).join('') + g('repteis', 62, 22, 1.2, '#fff', 0.45),
  e3: () => '<path d="M10 50c20-30 40 10 60-20s40 10 60-10" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M128 14l14-6-6 14z" fill="#fff"/>' + caveira(30, 22),
  e4: () => caveira(80, 30) + '<circle cx="80" cy="30" r="26" fill="none" stroke="#b6f070" stroke-width="2" stroke-dasharray="4 4"/>',
  e5: () => g('crocodilo', 40, 6, 2.6, '#fff') + estrela(130, 40, 10, '#f2c94c'),
  f1: () => [14, 26, 38, 50].map((y, i) => `<path d="M0 ${y}q40-${8 + i} 80 0t80 0" stroke="#fff" stroke-width="7" fill="none" opacity="${0.25 + i * 0.12}"/>`).join(''),
  f2: () => g('anfibios', 24, 16, 1.4, '#fff') + '<path d="M58 34c20-4 50-6 70 0" stroke="#e98fa8" stroke-width="5" fill="none" stroke-linecap="round"/>' + g('insetos', 124, 22, 0.8, '#fff'),
  f3: () => g('anfibios', 56, 6, 2.1, '#fff') + [[30, 20], [130, 18], [118, 48], [38, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#f2c94c"/><circle cx="${x + 6}" cy="${y + 4}" r="3" fill="#e0533d"/>`).join(''),
  f4: () => g('anfibios', 60, 10, 1.7, '#fff') + '<path d="M50 50h60" stroke="#fff" stroke-width="2"/>' + folhaC(20, 26, 1.5) + folhaC(118, 26, 1.5),
  f5: () => '<path d="M20 26c0-10 12-14 20-10 4-10 22-10 26 0 10-2 18 4 16 12z" fill="#ddd"/><path d="M60 30l-8 16h8l-6 14" stroke="#f2c94c" stroke-width="3" fill="none"/>' + [96, 112, 128, 144].map((x) => `<path d="M${x} 20l-5 14" stroke="#86b6cf" stroke-width="2"/>`).join(''),
  p1: () => [[20, 20], [44, 36], [70, 16], [96, 40], [122, 22]].map(([x, y]) => g('peixes', x, y, 0.9, '#fff')).join('') + '<path d="M0 60h160" stroke="#e0533d" stroke-width="3" opacity=".6"/>',
  p2: () => ondas(18, 0.4) + '<path d="M140 32H30M44 22 30 32l14 10" stroke="#fff" stroke-width="4" fill="none"/>' + ondas(48, 0.6),
  p3: () => '<path d="M30 12c40 0 80 10 100 20-20 10-60 20-100 20" fill="#fff" opacity=".9"/>' + [40, 54, 68, 82, 96, 110].map((x) => `<path d="M${x} 22l5 8 5-8M${x} 44l5-8 5 8" fill="#1f1b16"/>`).join(''),
  p4: () => g('poraque', 30, 10, 1.8, '#fff') + '<path d="M100 6l-12 24h12l-10 26" stroke="#f2c94c" stroke-width="4" fill="none" stroke-linejoin="round"/>',
  p5: () => ondas(52, 0.5) + g('tubarao', 30, 2, 3.4, '#fff'),
  o1: () => '<circle cx="80" cy="34" r="24" fill="#1f1b16"/><circle cx="66" cy="22" r="12" fill="#1f1b16"/><circle cx="98" cy="44" r="14" fill="#1f1b16"/>' + g('polvo', 120, 14, 1.3, '#fff'),
  o2: () => '<path d="M50 50c0-24 12-38 30-38s30 14 30 38z" fill="#f4e4d0"/><path d="M60 50c2-14 8-26 20-30M100 50c-2-14-8-26-20-30M80 20v30" stroke="#b9967a" stroke-width="2" fill="none"/>',
  o3: () => [30, 60, 90, 120].map((x, i) => `<path d="M${x} 64c0-20 ${i % 2 ? 14 : -14} -30 ${i % 2 ? 4 : -4} -46" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/>`).join(''),
  o4: () => '<g stroke="#aee0ff" stroke-width="3" stroke-linecap="round">' + [0, 60, 120].map((t) => `<g transform="rotate(${t} 80 32)"><path d="M80 8v48M72 14l8 8 8-8M72 50l8-8 8 8"/></g>`).join('') + '</g>',
  o5: () => ondas(56, 0.6) + g('kraken', 50, -4, 2.8, '#fff'),
  v1: () => '<path d="M50 54V14M50 14h44l-6 8 6 8H50" stroke="#fff" stroke-width="3" fill="#fff"/>' + g('aves', 104, 26, 1.2, '#fff'),
  v2: () => g('aves', 60, 2, 1.6, '#fff') + '<path d="M84 38l-10 22M84 38l10 22" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/>',
  v3: () => [[20, 30], [44, 14], [68, 36], [92, 18], [116, 34], [136, 12]].map(([x, y]) => g('aves', x, y, 0.85, '#fff')).join(''),
  v4: () => [[30, 40], [56, 24], [84, 44], [110, 26], [134, 42]].map(([x, y]) => `<path d="M${x} ${y}c-6-8 2-14 6-10 4-4 12 2 6 10z" fill="#e8d7a8"/><path d="M${x + 3} ${y}v-12" stroke="#fff" stroke-width="1"/>`).join(''),
  v5: () => '<path d="M20 50c0-14 18-18 28-12 6-16 36-16 42 0 14-4 28 4 26 14z" fill="#fff" opacity=".85"/><path d="M70 30V12h14l-3 4 3 4H70" fill="#f2c94c"/>',
  h1: () => '<path d="M80 6l30 10v16c0 14-14 24-30 28-16-4-30-14-30-28V16z" fill="none" stroke="#8fd3ff" stroke-width="4"/><path d="M80 14l22 8v10c0 10-10 18-22 21-12-3-22-11-22-21V22z" fill="#8fd3ff" opacity=".35"/>',
  h2: () => '<rect x="64" y="20" width="32" height="14" rx="3" fill="#ddd"/><path d="M58 18h-16M102 18h16M50 14v8M110 14v8" stroke="#ddd" stroke-width="3"/><path d="M80 34l-24 26h48z" fill="#f2c94c" opacity=".35"/>',
  h3: () => '<path d="M20 54l30-24" stroke="#ddd" stroke-width="8" stroke-linecap="round"/><circle cx="24" cy="54" r="8" fill="#888"/>' + estrela(118, 26, 16, '#f28a3d') + '<path d="M54 30q30-26 56-8" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" fill="none"/>',
  h4: () => '<path d="M10 32h110" stroke="#8fd3ff" stroke-width="10" stroke-linecap="round"/><path d="M10 32h110" stroke="#fff" stroke-width="3"/>' + estrela(132, 32, 14, '#8fd3ff'),
  h5: () => '<path d="M40 56 120 10" stroke="#ddd" stroke-width="5" stroke-linecap="round"/><path d="M40 56l-8 4 4-8z" fill="#ddd"/><rect x="52" y="40" width="12" height="6" transform="rotate(-30 58 43)" fill="#8f3f1e"/>' + '<path d="M90 50h40M96 56h28" stroke="#8fd3ff" stroke-width="2"/>',
  u1: () => g('mutantes', 56, 6, 2.1, '#b6f070'),
  u2: () => g('humanos', 66, 10, 1.6, '#fff', 0.5) + '<path d="M40 32a40 20 0 1 0 80 0" stroke="#b6f070" stroke-width="3" fill="none" stroke-dasharray="6 4"/><path d="M116 26l6 6-8 2z" fill="#b6f070"/>',
  u3: () => g('humanos', 30, 14, 1.4, '#fff') + '<path d="M72 32h20M86 26l8 6-8 6" stroke="#b6f070" stroke-width="3" fill="none"/>' + g('mutantes', 104, 12, 1.5, '#b6f070'),
  u4: () => '<path d="M30 40c20-20 80-20 100 0" stroke="#fff" stroke-width="3" fill="none"/>' + g('humanos', 40, 20, 1.1, '#fff') + g('mutantes', 98, 20, 1.1, '#b6f070'),
  u5: () => estrela(80, 32, 28, '#b6f070') + g('colosso', 64, 14, 1.4, '#1f1b16'),
  r1: () => [0, 1, 2, 3].map((i) => `<ellipse cx="54" cy="${50 - i * 7}" rx="14" ry="5" fill="#f2c94c" stroke="#a8801f"/>`).join('') + '<path d="M96 52 124 12M118 12l8 2-2 8M92 46l8 8" stroke="#ddd" stroke-width="4" stroke-linecap="round"/>',
  r2: () => '<path d="M0 64c10-20 30-26 50-22 10-14 34-16 46-4 18-12 44-6 64 6v20z" fill="#2c3a24"/>' + [[50, 34], [96, 28], [124, 40]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.5" ry="2.2" fill="#f2e35a"/><ellipse cx="${x + 10}" cy="${y}" rx="3.5" ry="2.2" fill="#f2e35a"/>`).join(''),
  r3: () => '<path d="M30 50h100M30 50l8-14 8 14 8-14 8 14 8-14 8 14 8-14 8 14 8-14 8 14 8-14 8 14" stroke="#ddd" stroke-width="3" fill="none"/>' + `<circle cx="80" cy="20" r="11" fill="none" stroke="#ddd" stroke-width="5" stroke-dasharray="5 3"/><circle cx="80" cy="20" r="4" fill="#ddd"/>`,
  r4: () => '<rect x="30" y="24" width="100" height="10" rx="2" fill="#a77b4f" transform="rotate(-8 80 29)"/><rect x="30" y="38" width="100" height="10" rx="2" fill="#8d6640" transform="rotate(6 80 43)"/><rect x="64" y="14" width="10" height="44" fill="#6f4f30"/><rect x="92" y="14" width="10" height="44" fill="#6f4f30"/>',
  r5: () => '<path d="M50 14 74 38M74 38l6-6 10 10-6 6zM110 14 86 38" stroke="#ddd" stroke-width="5" stroke-linecap="round" fill="none"/>' + estrela(80, 44, 10, '#f28a3d'),
  r6: () => '<rect x="54" y="18" width="52" height="38" fill="#a77b4f" stroke="#6f4f30" stroke-width="3"/><path d="M54 18l52 38M106 18 54 56" stroke="#6f4f30" stroke-width="3"/><path d="M40 16h-14M42 26h-20M40 36h-14" stroke="#ddd" stroke-width="2.5" stroke-linecap="round"/>',
  r7: () => '<path d="M40 56 80 10l40 46z" fill="#c9b48a"/><path d="M80 10v46M70 56l10-18 10 18z" fill="#4a3c28" stroke="#4a3c28"/><path d="M80 10l-4-6" stroke="#ddd" stroke-width="2"/>' + g('rebelde', 120, 24, 1, '#ddd'),
  r8: () => g('rebelde', 22, 14, 1.4, '#ddd') + '<path d="M60 26h18l28-14v40l-28-14H60z" fill="#ddd"/>' + [10, 18, 26].map((r) => `<path d="M${112 + r * 0.4} ${32 - r}a${r} ${r} 0 0 1 0 ${r * 2}" stroke="#f2c94c" stroke-width="2.5" fill="none"/>`).join(''),
  r9: () => '<path d="M52 8v48" stroke="#ddd" stroke-width="3"/><path d="M54 30h28l-5 6 5 6H54z" fill="#ddd" opacity=".7"/>' + '<path d="M100 14v30M90 34l10 12 10-12" stroke="#f2c94c" stroke-width="4" fill="none" stroke-linecap="round"/>',
  r10: () => '<ellipse cx="80" cy="42" rx="44" ry="14" fill="#2a2a2a" stroke="#ddd" stroke-width="3"/><path d="M48 40h64M54 48h52M58 34h44" stroke="#777" stroke-width="2"/>' + g('rebelde', 64, 2, 1.1, '#ddd') + '<path d="M104 8c8 6 8 14 0 20" stroke="#ddd" stroke-width="2.5" fill="none" stroke-dasharray="3 3"/>',
};
export function arteCarta(id, cor) {
  const fundo = cor || '#4a4a4a';
  const cena = CENAS[id] ? CENAS[id]() : '';
  return svg('0 0 160 64', `<defs><linearGradient id="c${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fundo}"/><stop offset="1" stop-color="#1f1b16"/></linearGradient></defs>
    <rect width="160" height="64" fill="url(#c${id})"/><g opacity=".14">${[20, 60, 100, 140].map((x) => `<circle cx="${x}" cy="32" r="34" fill="none" stroke="#fff"/>`).join('')}</g>${cena}`, ' class="arte" preserveAspectRatio="xMidYMid slice"');
}
