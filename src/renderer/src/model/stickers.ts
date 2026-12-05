// Built-in sticker set: small flat SVG drawings on a 100 × 100 grid.

const C = {
  coral: '#ff6b57',
  sun: '#ffc94a',
  mint: '#2ec4b6',
  purple: '#7c5cff',
  pink: '#ff8fb1',
  sky: '#6ec6ff',
  green: '#7bd389',
  leaf: '#3fa66a',
  brown: '#a0673f',
  ink: '#2b2d42',
  white: '#ffffff',
  cream: '#fff3d6'
}

const eyes = (y = 46, dx = 13, r = 4.5): string =>
  `<circle cx="${50 - dx}" cy="${y}" r="${r}" fill="${C.ink}"/><circle cx="${50 + dx}" cy="${y}" r="${r}" fill="${C.ink}"/>`
const smile = (y = 58, w = 12): string =>
  `<path d="M${50 - w} ${y} Q50 ${y + w} ${50 + w} ${y}" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`
const petals = (n: number, r: number, pr: number, color: string, cy = 50): string =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    return `<circle cx="${(50 + Math.cos(a) * r).toFixed(1)}" cy="${(cy + Math.sin(a) * r).toFixed(1)}" r="${pr}" fill="${color}"/>`
  }).join('')
const rays = (n: number, r1: number, r2: number, color: string): string =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    const p = (r: number): string => `${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`
    return `<path d="M${p(r1)} L${p(r2)}" stroke="${color}" stroke-width="7" stroke-linecap="round"/>`
  }).join('')

const SVGS: Record<string, { name: string; body: string }> = {
  heart: { name: 'Heart', body: `<path d="M50 88C25 70 8 55 8 34 8 19 19 9 32 9c8 0 14 4 18 11 4-7 10-11 18-11 13 0 24 10 24 25 0 21-17 36-42 54z" fill="${C.coral}"/><ellipse cx="30" cy="30" rx="8" ry="5" fill="#fff" opacity=".45" transform="rotate(-30 30 30)"/>` },
  star: { name: 'Star', body: `<path d="M50 6l12.6 27.4 29.9 3.3-22.3 20.2 6.2 29.5L50 71.4 23.6 86.4l6.2-29.5L7.5 36.7l29.9-3.3z" fill="${C.sun}" stroke="#f0a92b" stroke-width="3" stroke-linejoin="round"/>` },
  sparkle: { name: 'Sparkle', body: `<path d="M50 4C54 34 66 46 96 50 66 54 54 66 50 96 46 66 34 54 4 50 34 46 46 34 50 4z" fill="${C.sun}"/><path d="M82 8c1.5 8 4 10.5 12 12-8 1.5-10.5 4-12 12-1.5-8-4-10.5-12-12 8-1.5 10.5-4 12-12z" fill="${C.pink}"/>` },
  sun: { name: 'Sun', body: `${rays(12, 32, 45, C.sun)}<circle cx="50" cy="50" r="26" fill="${C.sun}"/>${eyes(46, 9, 3.5)}${smile(56, 9)}` },
  moon: { name: 'Moon', body: `<path d="M64 8A42 42 0 1 0 92 70 34 34 0 1 1 64 8z" fill="${C.sun}"/><circle cx="40" cy="62" r="4" fill="#f0a92b"/><circle cx="30" cy="40" r="3" fill="#f0a92b"/>` },
  cloud: { name: 'Cloud', body: `<path d="M26 78C13 78 6 69 8 59c-6-9 2-21 14-19 1-15 15-24 28-18 8-10 27-7 29 9 12 0 19 10 15 20 6 9-1 27-15 27z" fill="${C.sky}"/><path d="M26 78C13 78 6 69 8 59" stroke="#fff" stroke-width="0"/>` },
  rainbow: { name: 'Rainbow', body: `<path d="M8 78a42 42 0 0 1 84 0" fill="none" stroke="${C.coral}" stroke-width="9"/><path d="M17 78a33 33 0 0 1 66 0" fill="none" stroke="${C.sun}" stroke-width="9"/><path d="M26 78a24 24 0 0 1 48 0" fill="none" stroke="${C.mint}" stroke-width="9"/><path d="M35 78a15 15 0 0 1 30 0" fill="none" stroke="${C.purple}" stroke-width="9"/><ellipse cx="14" cy="82" rx="13" ry="8" fill="#fff" stroke="#e6e6f0" stroke-width="2"/><ellipse cx="86" cy="82" rx="13" ry="8" fill="#fff" stroke="#e6e6f0" stroke-width="2"/>` },
  balloon: { name: 'Balloon', body: `<path d="M50 70 Q46 82 54 90 Q60 96 52 99" fill="none" stroke="${C.ink}" stroke-width="2"/><ellipse cx="50" cy="38" rx="27" ry="32" fill="${C.coral}"/><path d="M45 69h10l-5 6z" fill="${C.coral}"/><ellipse cx="39" cy="26" rx="6" ry="10" fill="#fff" opacity=".4" transform="rotate(25 39 26)"/>` },
  flower: { name: 'Flower', body: `<path d="M50 60v36" stroke="${C.leaf}" stroke-width="5"/><ellipse cx="62" cy="84" rx="10" ry="5" fill="${C.leaf}" transform="rotate(-30 62 84)"/>${petals(6, 20, 14, C.pink, 40)}<circle cx="50" cy="40" r="12" fill="${C.sun}"/>` },
  leaf: { name: 'Leaf', body: `<path d="M18 84C14 44 40 14 88 12 88 58 60 86 18 84z" fill="${C.green}"/><path d="M18 84C40 62 58 42 80 22" fill="none" stroke="${C.leaf}" stroke-width="4" stroke-linecap="round"/>` },
  tree: { name: 'Tree', body: `<rect x="44" y="62" width="12" height="32" rx="3" fill="${C.brown}"/><circle cx="50" cy="36" r="26" fill="${C.green}"/><circle cx="30" cy="54" r="18" fill="${C.green}"/><circle cx="70" cy="54" r="18" fill="${C.green}"/><circle cx="40" cy="32" r="4" fill="${C.coral}"/><circle cx="62" cy="46" r="4" fill="${C.coral}"/><circle cx="34" cy="56" r="4" fill="${C.coral}"/>` },
  butterfly: { name: 'Butterfly', body: `<ellipse cx="30" cy="34" rx="22" ry="20" fill="${C.purple}"/><ellipse cx="70" cy="34" rx="22" ry="20" fill="${C.purple}"/><ellipse cx="33" cy="68" rx="16" ry="15" fill="${C.pink}"/><ellipse cx="67" cy="68" rx="16" ry="15" fill="${C.pink}"/><circle cx="30" cy="34" r="7" fill="${C.sun}"/><circle cx="70" cy="34" r="7" fill="${C.sun}"/><rect x="46" y="22" width="8" height="62" rx="4" fill="${C.ink}"/><path d="M48 24Q40 8 32 8M52 24Q60 8 68 8" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>` },
  cat: { name: 'Cat', body: `<path d="M14 18l22 18M86 18L64 36" stroke="#f4a259" stroke-width="0"/><path d="M14 12l26 20H60l26-20 4 46c0 20-18 34-40 34S10 78 10 58z" fill="#f4a259"/><path d="M18 22l14 12-14 6zM82 22L68 34l14 6z" fill="${C.pink}"/>${eyes(54, 15, 5)}<path d="M46 64h8l-4 5z" fill="${C.coral}"/><path d="M50 69q-6 6-12 2M50 69q6 6 12 2" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/><path d="M8 64h22M8 72l22-3M92 64H70M92 72l-22-3" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/>` },
  bear: { name: 'Bear', body: `<circle cx="22" cy="24" r="14" fill="${C.brown}"/><circle cx="78" cy="24" r="14" fill="${C.brown}"/><circle cx="22" cy="24" r="7" fill="#d9a066"/><circle cx="78" cy="24" r="7" fill="#d9a066"/><circle cx="50" cy="54" r="38" fill="${C.brown}"/><ellipse cx="50" cy="66" rx="17" ry="13" fill="#d9a066"/>${eyes(48, 14, 4.5)}<ellipse cx="50" cy="60" rx="6" ry="4.5" fill="${C.ink}"/><path d="M50 64v6M44 72q6 4 12 0" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/>` },
  bunny: { name: 'Bunny', body: `<ellipse cx="36" cy="24" rx="9" ry="22" fill="#f1f1f6"/><ellipse cx="64" cy="24" rx="9" ry="22" fill="#f1f1f6"/><ellipse cx="36" cy="24" rx="4" ry="15" fill="${C.pink}"/><ellipse cx="64" cy="24" rx="4" ry="15" fill="${C.pink}"/><circle cx="50" cy="62" r="32" fill="#f1f1f6"/>${eyes(58, 12, 4)}<path d="M46 67h8l-4 4z" fill="${C.pink}"/><circle cx="32" cy="70" r="5" fill="${C.pink}" opacity=".5"/><circle cx="68" cy="70" r="5" fill="${C.pink}" opacity=".5"/>` },
  paw: { name: 'Paw print', body: `<ellipse cx="50" cy="66" rx="22" ry="19" fill="${C.ink}"/><ellipse cx="22" cy="42" rx="9" ry="12" fill="${C.ink}"/><ellipse cx="40" cy="24" rx="9" ry="12" fill="${C.ink}"/><ellipse cx="60" cy="24" rx="9" ry="12" fill="${C.ink}"/><ellipse cx="78" cy="42" rx="9" ry="12" fill="${C.ink}"/>` },
  fish: { name: 'Fish', body: `<path d="M70 50L94 30v40z" fill="${C.coral}"/><ellipse cx="44" cy="50" rx="36" ry="24" fill="#ff9f43"/><path d="M40 30q8 20 0 40" fill="none" stroke="${C.sun}" stroke-width="5"/><circle cx="24" cy="44" r="5" fill="#fff"/><circle cx="23" cy="44" r="2.5" fill="${C.ink}"/>` },
  bird: { name: 'Bird', body: `<ellipse cx="50" cy="56" rx="32" ry="26" fill="${C.sky}"/><circle cx="68" cy="36" r="18" fill="${C.sky}"/><path d="M84 36l12 4-12 4z" fill="${C.sun}"/><circle cx="72" cy="32" r="3.5" fill="${C.ink}"/><path d="M26 52q18-4 30 14-22 4-30-14z" fill="#3a9ad9"/><path d="M40 82l-4 10M56 82l-2 10" stroke="${C.sun}" stroke-width="3" stroke-linecap="round"/>` },
  cake: { name: 'Birthday cake', body: `<rect x="16" y="48" width="68" height="40" rx="6" fill="${C.pink}"/><path d="M16 58q8 8 17 0t17 0 17 0 17 0" fill="none" stroke="#fff" stroke-width="5"/><rect x="10" y="86" width="80" height="6" rx="3" fill="${C.purple}"/><rect x="47" y="28" width="6" height="20" rx="2" fill="${C.sky}"/><path d="M50 12q8 10 0 15-8-5 0-15z" fill="${C.sun}"/>` },
  gift: { name: 'Gift', body: `<rect x="14" y="40" width="72" height="50" rx="5" fill="${C.purple}"/><rect x="10" y="28" width="80" height="16" rx="4" fill="#9b82ff"/><rect x="44" y="28" width="12" height="62" fill="${C.sun}"/><path d="M50 28c-6-16-26-18-24-6 1 6 14 6 24 6zM50 28c6-16 26-18 24-6-1 6-14 6-24 6z" fill="${C.sun}"/>` },
  icecream: { name: 'Ice cream', body: `<path d="M30 52h40L50 96z" fill="#e0a86b"/><path d="M36 60l26 14M64 60L38 74" stroke="#c98a4b" stroke-width="2.5"/><circle cx="38" cy="44" r="14" fill="${C.pink}"/><circle cx="62" cy="44" r="14" fill="${C.cream}"/><circle cx="50" cy="28" r="15" fill="#8fd3c6"/><circle cx="50" cy="12" r="6" fill="${C.coral}"/>` },
  crown: { name: 'Crown', body: `<path d="M12 78L8 30l22 18 20-30 20 30 22-18-4 48z" fill="${C.sun}" stroke="#f0a92b" stroke-width="3" stroke-linejoin="round"/><rect x="12" y="78" width="76" height="10" rx="3" fill="#f0a92b"/><circle cx="50" cy="60" r="6" fill="${C.coral}"/><circle cx="28" cy="64" r="4" fill="${C.mint}"/><circle cx="72" cy="64" r="4" fill="${C.mint}"/>` },
  music: { name: 'Music notes', body: `<path d="M36 74V22l50-10v52" fill="none" stroke="${C.purple}" stroke-width="7" stroke-linejoin="round"/><path d="M36 22l50-10v12L36 34z" fill="${C.purple}"/><ellipse cx="26" cy="76" rx="12" ry="9" fill="${C.purple}" transform="rotate(-20 26 76)"/><ellipse cx="76" cy="66" rx="12" ry="9" fill="${C.purple}" transform="rotate(-20 76 66)"/>` },
  camera: { name: 'Camera', body: `<rect x="8" y="28" width="84" height="58" rx="10" fill="${C.ink}"/><path d="M32 28l6-12h24l6 12z" fill="${C.ink}"/><circle cx="50" cy="57" r="20" fill="#fff"/><circle cx="50" cy="57" r="13" fill="${C.sky}"/><circle cx="45" cy="52" r="4" fill="#fff"/><rect x="72" y="36" width="12" height="7" rx="2" fill="${C.coral}"/>` },
  plane: { name: 'Paper plane', body: `<path d="M6 46L94 10 70 88 48 64z" fill="#fff" stroke="${C.sky}" stroke-width="4" stroke-linejoin="round"/><path d="M48 64L94 10 38 72z" fill="#d6ecff" stroke="${C.sky}" stroke-width="4" stroke-linejoin="round"/><path d="M10 84q14-8 22-4" fill="none" stroke="${C.sky}" stroke-width="3" stroke-dasharray="5 5" stroke-linecap="round"/>` },
  rocket: { name: 'Rocket', body: `<path d="M50 4c18 14 22 38 16 62H34C28 42 32 18 50 4z" fill="#f1f1f6" stroke="${C.ink}" stroke-width="3"/><circle cx="50" cy="34" r="9" fill="${C.sky}" stroke="${C.ink}" stroke-width="3"/><path d="M34 52L18 70l18-4zM66 52l16 18-18-4z" fill="${C.coral}"/><path d="M40 66q10 34 20 0z" fill="${C.sun}"/>` },
  planet: { name: 'Planet', body: `<circle cx="50" cy="50" r="26" fill="${C.purple}"/><path d="M30 40q20-8 40 0M28 56q22 6 44 0" fill="none" stroke="#9b82ff" stroke-width="5"/><ellipse cx="50" cy="52" rx="46" ry="12" fill="none" stroke="${C.sun}" stroke-width="5" transform="rotate(-18 50 52)"/><circle cx="14" cy="16" r="3" fill="${C.sun}"/><circle cx="86" cy="86" r="3" fill="${C.sun}"/>` },
  bolt: { name: 'Lightning', body: `<path d="M58 4L18 56h26l-8 40 46-56H54z" fill="${C.sun}" stroke="#f0a92b" stroke-width="3" stroke-linejoin="round"/>` },
  smiley: { name: 'Smiley', body: `<circle cx="50" cy="50" r="44" fill="${C.sun}"/>${eyes(40, 15, 6)}<path d="M26 56q24 30 48 0z" fill="${C.ink}"/><path d="M36 66q14 10 28 0" fill="${C.coral}"/>` },
  apple: { name: 'Apple', body: `<path d="M50 30c-10-8-38-8-38 22 0 26 18 42 28 42 5 0 7-3 10-3s5 3 10 3c10 0 28-16 28-42 0-30-28-30-38-22z" fill="${C.coral}"/><path d="M50 30q0-14 8-22" fill="none" stroke="${C.brown}" stroke-width="5" stroke-linecap="round"/><path d="M54 18q14-12 24-4-10 12-24 4z" fill="${C.green}"/><ellipse cx="30" cy="48" rx="5" ry="9" fill="#fff" opacity=".4"/>` },
  cherries: { name: 'Cherries', body: `<path d="M30 70Q36 36 64 12M70 64Q66 34 64 12" fill="none" stroke="${C.leaf}" stroke-width="4" stroke-linecap="round"/><path d="M64 12q18-6 26 6-16 6-26-6z" fill="${C.green}"/><circle cx="30" cy="74" r="16" fill="#e63946"/><circle cx="70" cy="68" r="16" fill="#e63946"/><circle cx="24" cy="68" r="4" fill="#fff" opacity=".5"/><circle cx="64" cy="62" r="4" fill="#fff" opacity=".5"/>` },
  banner: { name: 'Ribbon banner', body: `<path d="M4 40h18v30H4l8-15z" fill="#e9523e"/><path d="M96 40H78v30h18l-8-15z" fill="#e9523e"/><rect x="14" y="30" width="72" height="34" rx="3" fill="${C.coral}"/><path d="M14 64l8 6V58zM86 64l-8 6V58z" fill="#b8382a"/>` },
  flag: { name: 'Bunting', body: `<path d="M2 14q48 22 96 0" fill="none" stroke="${C.ink}" stroke-width="2.5"/><path d="M8 17l14 4-5 22z" fill="${C.coral}"/><path d="M28 23l15 3-6 22z" fill="${C.sun}"/><path d="M50 26l15 0-7 22z" fill="${C.mint}"/><path d="M72 24l15-4-4 22z" fill="${C.purple}"/>` },
  confetti: { name: 'Confetti', body: `<rect x="12" y="14" width="10" height="5" rx="1" fill="${C.coral}" transform="rotate(30 17 16)"/><rect x="70" y="10" width="10" height="5" rx="1" fill="${C.mint}" transform="rotate(-25 75 12)"/><rect x="40" y="40" width="10" height="5" rx="1" fill="${C.purple}" transform="rotate(60 45 42)"/><rect x="80" y="56" width="10" height="5" rx="1" fill="${C.sun}" transform="rotate(15 85 58)"/><rect x="16" y="70" width="10" height="5" rx="1" fill="${C.sky}" transform="rotate(-40 21 72)"/><rect x="56" y="82" width="10" height="5" rx="1" fill="${C.pink}" transform="rotate(35 61 84)"/><circle cx="44" cy="14" r="4" fill="${C.sun}"/><circle cx="88" cy="32" r="3.5" fill="${C.coral}"/><circle cx="24" cy="44" r="3.5" fill="${C.mint}"/><circle cx="64" cy="62" r="4" fill="${C.sky}"/><circle cx="38" cy="88" r="3.5" fill="${C.purple}"/><circle cx="86" cy="88" r="3" fill="${C.mint}"/><path d="M58 26q4-6 8 0t8 0" fill="none" stroke="${C.pink}" stroke-width="3" stroke-linecap="round"/><path d="M8 54q4-6 8 0t8 0" fill="none" stroke="${C.sun}" stroke-width="3" stroke-linecap="round"/>` },
  snowflake: { name: 'Snowflake', body: `${[0, 60, 120].map((a) => `<g transform="rotate(${a} 50 50)"><path d="M50 6v88M50 20l-9-9M50 20l9-9M50 80l-9 9M50 80l9 9M50 34l-7-7M50 34l7-7M50 66l-7 7M50 66l7 7" fill="none" stroke="${C.sky}" stroke-width="5" stroke-linecap="round"/></g>`).join('')}<circle cx="50" cy="50" r="6" fill="#fff" stroke="${C.sky}" stroke-width="4"/>` },
  xmastree: { name: 'Christmas tree', body: `<rect x="44" y="80" width="12" height="16" rx="2" fill="${C.brown}"/><path d="M50 14L22 50h12L16 82h68L66 50h12z" fill="${C.leaf}"/><path d="M50 14L30 42h40z" fill="${C.green}"/><path d="M50 4l3.5 7.5 8 .9-6 5.4 1.7 8L50 21.8 42.8 25.8l1.7-8-6-5.4 8-.9z" fill="${C.sun}"/><circle cx="40" cy="42" r="4" fill="${C.coral}"/><circle cx="60" cy="58" r="4" fill="${C.sun}"/><circle cx="36" cy="70" r="4" fill="${C.sky}"/><circle cx="64" cy="74" r="4" fill="${C.coral}"/><circle cx="50" cy="62" r="3.5" fill="#fff"/>` },
  ornament: { name: 'Bauble', body: `<path d="M50 4q10 0 8 10" fill="none" stroke="#f0a92b" stroke-width="3"/><rect x="40" y="12" width="20" height="12" rx="3" fill="#f0a92b"/><circle cx="50" cy="60" r="36" fill="#e63946"/><path d="M15 54q35 14 70 0" fill="none" stroke="${C.sun}" stroke-width="6"/><path d="M18 72q32 12 64 0" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/><ellipse cx="36" cy="42" rx="6" ry="10" fill="#fff" opacity=".45" transform="rotate(35 36 42)"/>` },
  candycane: { name: 'Candy cane', body: `<path d="M38 94V36a16 16 0 0 1 32 0v8" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"/><path d="M38 94V36a16 16 0 0 1 32 0v8" fill="none" stroke="#e63946" stroke-width="14" stroke-linecap="round" stroke-dasharray="7 7"/><path d="M38 94V36a16 16 0 0 1 32 0v8" fill="none" stroke="${C.ink}" stroke-width="1" opacity=".15"/>` },
  snowman: { name: 'Snowman', body: `<circle cx="50" cy="72" r="24" fill="#fff" stroke="#d6e6f5" stroke-width="3"/><circle cx="50" cy="38" r="17" fill="#fff" stroke="#d6e6f5" stroke-width="3"/><rect x="34" y="4" width="32" height="18" rx="2" fill="${C.ink}"/><rect x="28" y="20" width="44" height="5" rx="2" fill="${C.ink}"/><circle cx="44" cy="35" r="2.6" fill="${C.ink}"/><circle cx="56" cy="35" r="2.6" fill="${C.ink}"/><path d="M50 40l14 4-14 2z" fill="#ff9f43"/><path d="M32 52q18 8 36 0l-2 6q-16 6-32 0z" fill="#e63946"/><circle cx="50" cy="66" r="2.6" fill="${C.ink}"/><circle cx="50" cy="76" r="2.6" fill="${C.ink}"/>` },
  pin: { name: 'Map pin', body: `<ellipse cx="50" cy="92" rx="16" ry="5" fill="${C.ink}" opacity=".18"/><path d="M50 92C34 66 20 54 20 36a30 30 0 0 1 60 0c0 18-14 30-30 56z" fill="${C.coral}"/><circle cx="50" cy="36" r="12" fill="#fff"/>` },
  suitcase: { name: 'Suitcase', body: `<path d="M38 26V16h24v10" fill="none" stroke="${C.brown}" stroke-width="6" stroke-linejoin="round"/><rect x="10" y="26" width="80" height="60" rx="9" fill="#f4a259"/><rect x="26" y="26" width="7" height="60" fill="${C.brown}"/><rect x="67" y="26" width="7" height="60" fill="${C.brown}"/><circle cx="50" cy="46" r="9" fill="${C.mint}"/><rect x="42" y="62" width="18" height="11" rx="2" fill="#fff" transform="rotate(-8 51 67)"/><circle cx="20" cy="90" r="4" fill="${C.ink}"/><circle cx="80" cy="90" r="4" fill="${C.ink}"/>` },
  palm: { name: 'Palm tree', body: `<path d="M52 96Q46 64 56 34" fill="none" stroke="${C.brown}" stroke-width="8" stroke-linecap="round"/><path d="M56 34Q38 18 14 30 34 30 56 34zM56 34Q46 10 26 8 40 20 56 34zM56 34Q70 8 90 12 72 20 56 34zM56 34Q80 26 94 42 74 36 56 34zM56 34Q34 34 22 54 36 40 56 34z" fill="${C.green}" stroke="${C.leaf}" stroke-width="2" stroke-linejoin="round"/><circle cx="52" cy="38" r="5" fill="${C.brown}"/><circle cx="60" cy="40" r="5" fill="${C.brown}"/><ellipse cx="50" cy="96" rx="30" ry="4" fill="${C.sun}"/>` },
  rattle: { name: 'Baby rattle', body: `<path d="M58 58l26 26" stroke="${C.sky}" stroke-width="10" stroke-linecap="round"/><circle cx="86" cy="86" r="8" fill="${C.pink}"/><circle cx="40" cy="40" r="30" fill="${C.sun}"/><path d="M14 30q26 14 52 0M14 50q26 14 52 0" fill="none" stroke="#fff" stroke-width="5"/><circle cx="30" cy="40" r="4" fill="${C.pink}"/><circle cx="50" cy="40" r="4" fill="${C.mint}"/><ellipse cx="28" cy="22" rx="6" ry="4" fill="#fff" opacity=".5" transform="rotate(-30 28 22)"/>` },
  footprints: { name: 'Baby feet', body: `<g fill="${C.pink}"><ellipse cx="32" cy="62" rx="13" ry="22" transform="rotate(-12 32 62)"/><circle cx="20" cy="34" r="4.5"/><circle cx="28" cy="31" r="4"/><circle cx="35" cy="31" r="3.6"/><circle cx="41" cy="33" r="3.2"/><circle cx="46" cy="37" r="2.8"/></g><g fill="${C.sky}"><ellipse cx="70" cy="50" rx="13" ry="22" transform="rotate(12 70 50)"/><circle cx="82" cy="22" r="4.5"/><circle cx="74" cy="19" r="4"/><circle cx="67" cy="19" r="3.6"/><circle cx="61" cy="21" r="3.2"/><circle cx="56" cy="25" r="2.8"/></g>` }
}

/** Shown in the sticker panel, in this order. */
export const BUILTIN_STICKERS = Object.entries(SVGS).map(([id, s]) => ({ id, name: s.name }))

const urls = new Map<string, string>()

/** Data URL for a built-in sticker (drawn at 512 px so it stays crisp when large). */
export function builtinStickerUrl(id: string): string | null {
  const s = SVGS[id]
  if (!s) return null
  let url = urls.get(id)
  if (!url) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">${s.body}</svg>`
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    urls.set(id, url)
  }
  return url
}
