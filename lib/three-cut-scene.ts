// Scène « la découpe » : un planchot en bois, une côtelette de bœuf avec son os,
// tranchée par un couteau de chef, puis un citron coupé en deux. Autour : des
// tranches de pastèque et des tomates cerises déjà coupées, une carafe de jus
// d’ananas et des éclats d’ananas qui flottent.
// Tout est modélisé et texturé à la volée : aucune image n’est chargée.

type Three = typeof import('three');
type Mesh = import('three').Mesh;
type Texture = import('three').Texture;
type Group = import('three').Group;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);

function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function colorTexture(THREE: Three, c: HTMLCanvasElement, repeat = 1): Texture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  return tex;
}

// Bump et rugosité : textures linéaires (ni sRGB ni répétition colorée).
function dataTexture(THREE: Three, c: HTMLCanvasElement, repeat = 1): Texture {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  return tex;
}

/* ------------------------------------------------------------------ bois */

function woodTextures(THREE: Three) {
  const map = canvas(1024);
  const bump = canvas(512);
  const rough = canvas(512);
  const m = map.getContext('2d')!;
  const b = bump.getContext('2d')!;
  const r = rough.getContext('2d')!;

  const base = m.createLinearGradient(0, 0, 1024, 1024);
  base.addColorStop(0, '#c99660');
  base.addColorStop(0.42, '#b8814c');
  base.addColorStop(1, '#9d6537');
  m.fillStyle = base;
  m.fillRect(0, 0, 1024, 1024);

  b.fillStyle = '#8a8a8a';
  b.fillRect(0, 0, 512, 512);
  r.fillStyle = '#b4b4b4';
  r.fillRect(0, 0, 512, 512);

  // Veines : lignes ondulées, plus ou moins marquées.
  for (let i = 0; i < 150; i++) {
    const y0 = Math.random() * 1024;
    const amp = 2 + Math.random() * 8;
    const freq = 0.003 + Math.random() * 0.009;
    const phase = Math.random() * Math.PI * 2;
    const w = 0.7 + Math.random() * 2.6;
    const alpha = 0.05 + Math.random() * 0.14;

    m.beginPath();
    b.beginPath();
    m.moveTo(-20, y0);
    b.moveTo(-20, y0 / 2);
    for (let x = 0; x <= 1060; x += 16) {
      const y = y0 + Math.sin(x * freq + phase) * amp;
      m.lineTo(x, y);
      b.lineTo(x / 2, y / 2);
    }
    m.strokeStyle = `rgba(${70 + Math.random() * 26 | 0},${42 + Math.random() * 18 | 0},${20 + Math.random() * 14 | 0},${alpha})`;
    m.lineWidth = w;
    m.stroke();
    b.strokeStyle = `rgba(40,40,40,${0.25 + alpha})`;
    b.lineWidth = w * 0.5;
    b.stroke();
  }

  // Petits accidents du bois (nœuds, éraflures).
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const rx = 6 + Math.random() * 34;
    const ry = 0.8 + Math.random() * 1.6;
    const a = Math.random() * Math.PI;
    m.globalAlpha = 0.1 + Math.random() * 0.12;
    m.fillStyle = i % 2 ? '#6b4123' : '#e7c197';
    m.beginPath();
    m.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
    m.fill();
  }
  m.globalAlpha = 1;

  // Rugosité : le bois est plus lisse là où il est huilé.
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rad = 30 + Math.random() * 110;
    const g = r.createRadialGradient(x, y, 0, x, y, rad);
    const v = 150 + Math.random() * 70 | 0;
    g.addColorStop(0, `rgba(${v},${v},${v},0.32)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    r.fillStyle = g;
    r.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  return {
    map: colorTexture(THREE, map),
    bump: dataTexture(THREE, bump),
    rough: dataTexture(THREE, rough),
  };
}

/* ------------------------------------------------------------------ viande */

function meatTextures(THREE: Three) {
  const map = canvas(768);
  const bump = canvas(512);
  const rough = canvas(512);
  const m = map.getContext('2d')!;
  const b = bump.getContext('2d')!;
  const r = rough.getContext('2d')!;

  m.fillStyle = '#7a1820';
  m.fillRect(0, 0, 768, 768);

  // Zones plus claires, plus « viande ».
  for (let i = 0; i < 34; i++) {
    const x = Math.random() * 768;
    const y = Math.random() * 768;
    const rad = 40 + Math.random() * 150;
    const g = m.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(178,58,58,${0.12 + Math.random() * 0.22})`);
    g.addColorStop(1, 'rgba(120,24,32,0)');
    m.fillStyle = g;
    m.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  b.fillStyle = '#808080';
  b.fillRect(0, 0, 512, 512);
  r.fillStyle = '#9c9c9c';
  r.fillRect(0, 0, 512, 512);

  // Fibres musculaires : fines stries dans le sens de la longueur.
  for (let i = 0; i < 340; i++) {
    const y0 = Math.random() * 768;
    const amp = 1 + Math.random() * 4;
    const phase = Math.random() * Math.PI * 2;
    const alpha = 0.04 + Math.random() * 0.1;

    m.beginPath();
    m.moveTo(-10, y0);
    for (let x = 0; x <= 780; x += 12) {
      m.lineTo(x, y0 + Math.sin(x * 0.02 + phase) * amp + (Math.random() - 0.5) * 1.6);
    }
    m.strokeStyle = `rgba(${58 + Math.random() * 30 | 0},${10 + Math.random() * 14 | 0},${14 + Math.random() * 16 | 0},${alpha})`;
    m.lineWidth = 0.6 + Math.random() * 1.7;
    m.stroke();

    b.beginPath();
    b.moveTo(-10, y0 / 1.5);
    for (let x = 0; x <= 520; x += 10) {
      b.lineTo(x, y0 / 1.5 + Math.sin(x * 0.03 + phase) * amp);
    }
    b.strokeStyle = `rgba(${Math.random() > 0.5 ? 110 : 56},${Math.random() > 0.5 ? 110 : 56},${Math.random() > 0.5 ? 110 : 56},0.22)`;
    b.lineWidth = 1;
    b.stroke();
  }

  // Persillé : filaments de gras clairs.
  for (let i = 0; i < 30; i++) {
    m.beginPath();
    let y = Math.random() * 768;
    m.moveTo(-10, y);
    const step = 10 + Math.random() * 8;
    const amp = 3 + Math.random() * 7;
    const freq = 0.012 + Math.random() * 0.02;
    for (let x = 0; x <= 780; x += step) {
      y += Math.sin(x * freq + i * 1.7) * amp + (Math.random() - 0.5) * 2;
      m.lineTo(x, y);
    }
    m.strokeStyle = `rgba(243,214,201,${0.16 + Math.random() * 0.3})`;
    m.lineWidth = 1 + Math.random() * 4.2;
    m.lineJoin = 'round';
    m.stroke();
  }

  // Petits îlots de gras.
  for (let i = 0; i < 90; i++) {
    m.fillStyle = `rgba(246,225,212,${0.1 + Math.random() * 0.28})`;
    m.beginPath();
    m.ellipse(Math.random() * 768, Math.random() * 768, 1 + Math.random() * 7, 1 + Math.random() * 4, Math.random() * Math.PI, 0, Math.PI * 2);
    m.fill();
  }

  // Bords plus sombres (viande maturée).
  const edge = m.createRadialGradient(384, 384, 230, 384, 384, 470);
  edge.addColorStop(0, 'rgba(40,8,12,0)');
  edge.addColorStop(1, 'rgba(40,8,12,0.6)');
  m.fillStyle = edge;
  m.fillRect(0, 0, 768, 768);

  // Rugosité : la surface est luisante par endroits.
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rad = 16 + Math.random() * 70;
    const g = r.createRadialGradient(x, y, 0, x, y, rad);
    const v = 110 + Math.random() * 90 | 0;
    g.addColorStop(0, `rgba(${v},${v},${v},0.55)`);
    g.addColorStop(1, 'rgba(140,140,140,0)');
    r.fillStyle = g;
    r.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Pores.
  b.globalAlpha = 0.5;
  for (let i = 0; i < 700; i++) {
    b.fillStyle = Math.random() > 0.5 ? '#6b6b6b' : '#9a9a9a';
    b.beginPath();
    b.arc(Math.random() * 512, Math.random() * 512, 0.6 + Math.random() * 1.6, 0, Math.PI * 2);
    b.fill();
  }
  b.globalAlpha = 1;

  return {
    map: colorTexture(THREE, map),
    bump: dataTexture(THREE, bump),
    rough: dataTexture(THREE, rough),
  };
}

/* ------------------------------------------------------------------ citron */

function lemonPeelTextures(THREE: Three) {
  const map = canvas(768);
  const bump = canvas(512);
  const m = map.getContext('2d')!;
  const b = bump.getContext('2d')!;

  m.fillStyle = '#edc01a';
  m.fillRect(0, 0, 768, 768);
  b.fillStyle = '#8c8c8c';
  b.fillRect(0, 0, 512, 512);

  // Zeste : millions de petits pores.
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * 768;
    const y = Math.random() * 768;
    const rad = 0.9 + Math.random() * 2.6;
    m.fillStyle = Math.random() > 0.5
      ? `rgba(190,140,4,${0.1 + Math.random() * 0.28})`
      : `rgba(255,231,124,${0.08 + Math.random() * 0.3})`;
    m.beginPath();
    m.arc(x, y, rad, 0, Math.PI * 2);
    m.fill();

    b.fillStyle = Math.random() > 0.4 ? 'rgba(60,60,60,0.55)' : 'rgba(180,180,180,0.5)';
    b.beginPath();
    b.arc(x / 1.5, y / 1.5, rad / 1.5, 0, Math.PI * 2);
    b.fill();
  }

  return { map: colorTexture(THREE, map), bump: dataTexture(THREE, bump) };
}

function lemonFaceTexture(THREE: Three): Texture {
  const S = 768;
  const c = canvas(S);
  const g = c.getContext('2d')!;
  const cx = S / 2;
  const cy = S / 2;
  const R = S / 2 - 8;

  // Écorce vue de dessus.
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fillStyle = '#eec21b';
  g.fill();
  g.beginPath();
  g.arc(cx, cy, R * 0.965, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(176,126,4,0.55)';
  g.lineWidth = 6;
  g.stroke();

  // Mésoderme (la partie blanche).
  g.beginPath();
  g.arc(cx, cy, R * 0.925, 0, Math.PI * 2);
  g.fillStyle = '#fdf5d8';
  g.fill();

  const wedges = 10;
  for (let i = 0; i < wedges; i++) {
    const a0 = (i / wedges) * Math.PI * 2 + 0.045;
    const a1 = ((i + 1) / wedges) * Math.PI * 2 - 0.045;

    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, R * 0.86, a0, a1);
    g.closePath();

    const wedgeGrad = g.createRadialGradient(cx, cy, 10, cx, cy, R * 0.86);
    wedgeGrad.addColorStop(0, i % 2 ? '#fae9a0' : '#fdf0b6');
    wedgeGrad.addColorStop(1, i % 2 ? '#f2d25c' : '#f7df7c');
    g.fillStyle = wedgeGrad;
    g.fill();

    // Pulpe : petites vésicules de jus.
    g.save();
    g.clip();
    for (let k = 0; k < 90; k++) {
      const ang = a0 + Math.random() * (a1 - a0);
      const rad = Math.random() * R * 0.84;
      g.fillStyle = `rgba(255,255,240,${0.12 + Math.random() * 0.3})`;
      g.beginPath();
      g.ellipse(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 2 + Math.random() * 6, 1 + Math.random() * 3, ang, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, R * 0.86, a0, a1);
    g.closePath();
    g.strokeStyle = 'rgba(255,250,225,0.9)';
    g.lineWidth = 4;
    g.stroke();
  }

  // Cœur blanc.
  g.beginPath();
  g.arc(cx, cy, R * 0.075, 0, Math.PI * 2);
  g.fillStyle = '#fdf5d8';
  g.fill();
  g.strokeStyle = 'rgba(240,222,160,0.9)';
  g.lineWidth = 3;
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* --------------------------------------------------- pastèque et tomates */

const MELON_R = 0.55;
const MELON_T = 0.26;
const MELON_FLESH_R = MELON_R * 0.87;
const MELON_PITH_R = MELON_R * 0.94;

function melonFleshTexture(THREE: Three): Texture {
  const S = 768;
  const c = canvas(S);
  const g = c.getContext('2d')!;
  const cx = S / 2;
  const cy = S / 2;
  const R = S / 2 - 6;

  // Chair : rose au cœur, rouge profond vers l’écorce.
  const grd = g.createRadialGradient(cx, cy, 10, cx, cy, R);
  grd.addColorStop(0, '#f4707f');
  grd.addColorStop(0.5, '#e8405a');
  grd.addColorStop(0.85, '#d42a46');
  grd.addColorStop(1, '#bf1f39');
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fillStyle = grd;
  g.fill();

  // Faisceaux de fibres qui partent du cœur.
  for (let i = 0; i < 460; i++) {
    const a = Math.random() * Math.PI * 2;
    const r0 = Math.random() * R * 0.94;
    const len = 16 + Math.random() * 150;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len));
    g.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(150,16,44,0.13)';
    g.lineWidth = 0.7 + Math.random() * 2;
    g.stroke();
  }

  // Pulpe : cellules de jus.
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * R * 0.96;
    g.fillStyle = Math.random() > 0.4
      ? `rgba(255,214,220,${0.06 + Math.random() * 0.16})`
      : `rgba(176,20,52,${0.05 + Math.random() * 0.14})`;
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 1.5 + Math.random() * 6, 1 + Math.random() * 4, a, 0, Math.PI * 2);
    g.fill();
  }

  // Pépins.
  for (let i = 0; i < 84; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * R * 0.8;
    const w = 5 + Math.random() * 5;
    const h = 2.1 + Math.random() * 2;
    g.save();
    g.translate(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    g.rotate(a + Math.PI / 2 + (Math.random() - 0.5) * 0.7);
    g.fillStyle = Math.random() > 0.22 ? '#26120f' : '#4b2418';
    g.beginPath();
    g.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.3)';
    g.beginPath();
    g.ellipse(-w * 0.22, -h * 0.28, w * 0.36, h * 0.28, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  // La forme extrudée donne des UV en coordonnées de forme : on recadre pour
  // que la face coupée tombe pile sur le disque de la texture.
  tex.repeat.set(1 / (2 * MELON_R), 1 / (2 * MELON_R));
  tex.offset.set(0.5, 0.5);
  return tex;
}

function tomatoFaceTexture(THREE: Three): Texture {
  const S = 512;
  const c = canvas(S);
  const g = c.getContext('2d')!;
  const cx = S / 2;
  const cy = S / 2;
  const R = S / 2 - 3;

  const grd = g.createRadialGradient(cx, cy, 6, cx, cy, R);
  grd.addColorStop(0, '#e8695f');
  grd.addColorStop(0.6, '#d83a3a');
  grd.addColorStop(1, '#c2202b');
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fillStyle = grd;
  g.fill();

  // Loges de gel translucide.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.35;
    const gx = cx + Math.cos(a) * R * 0.44;
    const gy = cy + Math.sin(a) * R * 0.44;
    const gg = g.createRadialGradient(gx, gy, 2, gx, gy, R * 0.44);
    gg.addColorStop(0, 'rgba(246,186,158,0.6)');
    gg.addColorStop(1, 'rgba(200,60,50,0)');
    g.fillStyle = gg;
    g.beginPath();
    g.arc(gx, gy, R * 0.44, 0, Math.PI * 2);
    g.fill();
  }

  // Pépins crème.
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = R * (0.32 + Math.random() * 0.48);
    const w = 3 + Math.random() * 3.4;
    const h = 1.6 + Math.random() * 1.6;
    g.save();
    g.translate(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    g.rotate(a + Math.PI / 2);
    g.fillStyle = 'rgba(243,229,166,0.92)';
    g.beginPath();
    g.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

type MelonMats = {
  face: import('three').Material;
  side: import('three').Material;
  pith: import('three').Material;
  skin: import('three').Material;
};

// Tranche « demi-lune » : chair bombée, liseré blanc, écorce verte. Le tracé
// peut se limiter à un secteur : la tranche est alors une moitié que la lame
// peut réellement séparer de sa voisine.
function buildMelonSlice(
  THREE: Three,
  mats: MelonMats,
  scale = 1,
  a0 = 0,
  a1 = Math.PI,
): Group {
  const group = new THREE.Group();
  const at = (r: number, a: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];

  const fleshShape = new THREE.Shape();
  const [fsx, fsy] = at(MELON_FLESH_R, a0);
  fleshShape.moveTo(fsx, fsy);
  fleshShape.absarc(0, 0, MELON_FLESH_R, a0, a1, false);
  fleshShape.lineTo(0, 0);
  fleshShape.closePath();
  const fleshGeo = new THREE.ExtrudeGeometry(fleshShape, {
    depth: MELON_T * 0.84,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 44,
  });
  fleshGeo.rotateX(-Math.PI / 2);
  const flesh = new THREE.Mesh(fleshGeo, [mats.side, mats.face]);
  flesh.castShadow = true;
  flesh.receiveShadow = true;
  group.add(flesh);

  const band = (outer: number, inner: number, mat: import('three').Material) => {
    const shape = new THREE.Shape();
    const [ox, oy] = at(outer, a0);
    shape.moveTo(ox, oy);
    shape.absarc(0, 0, outer, a0, a1, false);
    const [ix, iy] = at(inner, a1);
    shape.lineTo(ix, iy);
    shape.absarc(0, 0, inner, a1, a0, true);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: MELON_T,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 44,
    });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  group.add(band(MELON_PITH_R, MELON_FLESH_R * 0.99, mats.pith));
  group.add(band(MELON_R, MELON_PITH_R * 0.995, mats.skin));
  group.scale.setScalar(scale);
  return group;
}

function buildTomatoHalf(
  THREE: Three,
  r: number,
  skin: import('three').Material,
  flesh: import('three').Material,
): Group {
  const group = new THREE.Group();

  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(r, 30, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    skin,
  );
  bowl.position.y = r;
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  group.add(bowl);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.985, r * 0.045, 10, 40), skin);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = r - 0.002;
  rim.castShadow = true;
  group.add(rim);

  const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.985, 46), flesh);
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = r - 0.004;
  cap.receiveShadow = true;
  group.add(cap);

  return group;
}

function buildTomatoCalyx(THREE: Three, r: number, calyx: import('three').Material): Group {
  const group = new THREE.Group();

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(r * 0.26, r * 0.26, 0, r * 0.72);
  leafShape.quadraticCurveTo(-r * 0.26, r * 0.26, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 14,
  });
  leafGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(leafGeo, calyx);
    leaf.rotation.y = (i / 5) * Math.PI * 2 + 0.25;
    leaf.position.y = r * 1.74;
    leaf.castShadow = true;
    group.add(leaf);
  }

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.07, r * 0.11, r * 0.3, 10), calyx);
  stem.position.y = r * 1.86;
  stem.rotation.z = 0.12;
  stem.castShadow = true;
  group.add(stem);

  return group;
}

function buildTomato(
  THREE: Three,
  r: number,
  skin: import('three').Material,
  calyx: import('three').Material,
): Group {
  const group = new THREE.Group();

  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 34, 26), skin);
  body.scale.set(1, 0.9, 1);
  body.position.y = r * 0.9;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  group.add(buildTomatoCalyx(THREE, r, calyx));

  return group;
}

// Tomate entière en deux moitiés verticales : la lame peut la fendre pour de
// vrai, chair bien plate au niveau de la coupe.
function buildTomatoSplit(
  THREE: Three,
  r: number,
  skin: import('three').Material,
  calyx: import('three').Material,
  flesh: import('three').Material,
): { group: Group; a: Group; b: Group } {
  const group = new THREE.Group();

  const makeHalf = (side: 1 | -1) => {
    const half = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.SphereGeometry(r, 26, 22, side === 1 ? Math.PI / 2 : -Math.PI / 2, Math.PI),
      skin,
    );
    body.scale.set(1, 0.9, 1);
    body.position.y = r * 0.9;
    body.castShadow = true;
    body.receiveShadow = true;
    half.add(body);

    const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.992, 34), flesh);
    cap.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
    cap.scale.set(1, 0.9, 1);
    cap.position.y = r * 0.9;
    cap.receiveShadow = true;
    half.add(cap);

    return half;
  };

  const a = makeHalf(-1);
  const b = makeHalf(1);
  b.add(buildTomatoCalyx(THREE, r, calyx));
  group.add(a, b);

  return { group, a, b };
}

/* ------------------------------------------------------------- ananas */

function pineappleTexture(THREE: Three): Texture {
  const S = 512;
  const c = canvas(S);
  const g = c.getContext('2d')!;

  const base = g.createLinearGradient(0, 0, S, S);
  base.addColorStop(0, '#ffe28a');
  base.addColorStop(0.45, '#f9cd47');
  base.addColorStop(1, '#eeb32c');
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);

  // Fibres charnues, dans le sens de la longueur.
  for (let i = 0; i < 460; i++) {
    const y = Math.random() * S;
    const amp = 0.6 + Math.random() * 2.4;
    g.beginPath();
    g.moveTo(-12, y);
    for (let x = 0; x <= S + 12; x += 14) {
      g.lineTo(x, y + Math.sin(x * 0.045 + i * 0.7) * amp);
    }
    g.strokeStyle = Math.random() > 0.45
      ? `rgba(255,248,208,${0.1 + Math.random() * 0.2})`
      : `rgba(198,132,16,${0.06 + Math.random() * 0.16})`;
    g.lineWidth = 0.6 + Math.random() * 2.4;
    g.stroke();
  }

  // Petites poches de jus et cristaux de sucre.
  for (let i = 0; i < 260; i++) {
    g.fillStyle = Math.random() > 0.5
      ? `rgba(255,255,225,${0.1 + Math.random() * 0.25})`
      : `rgba(206,138,26,${0.06 + Math.random() * 0.14})`;
    g.beginPath();
    g.ellipse(Math.random() * S, Math.random() * S, 1.4 + Math.random() * 6, 0.8 + Math.random() * 2.6, Math.random() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  return colorTexture(THREE, c, 2);
}

// Quartier d’ananas : pointe au centre, dos bombé.
function buildPineappleChunk(
  THREE: Three,
  face: import('three').Material,
  side: import('three').Material,
  scale = 1,
): Group {
  const R = 0.3;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(R, 0);
  shape.absarc(0, 0, R, 0, 0.95, false);
  shape.lineTo(0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 26,
  });
  geo.center();
  geo.rotateX(-Math.PI / 2);

  const mesh = new THREE.Mesh(geo, [side, face]);
  mesh.castShadow = true;

  const group = new THREE.Group();
  group.add(mesh);
  group.scale.setScalar(scale);
  return group;
}

// Rondelle d’ananas évidée.
function buildPineappleRing(
  THREE: Three,
  face: import('three').Material,
  side: import('three').Material,
  scale = 1,
): Group {
  const R = 0.27;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, R, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, R * 0.32, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 40,
  });
  geo.center();
  geo.rotateX(-Math.PI / 2);

  const mesh = new THREE.Mesh(geo, [side, face]);
  mesh.castShadow = true;

  const group = new THREE.Group();
  group.add(mesh);
  group.scale.setScalar(scale);
  return group;
}

/* --------------------------------------------------------- carafe de jus */

function buildCarafe(
  THREE: Three,
  glass: import('three').Material,
  juice: import('three').Material,
): Group {
  const group = new THREE.Group();

  const profile = [
    [0.015, 0], [0.19, 0.004], [0.262, 0.03], [0.3, 0.1], [0.318, 0.3],
    [0.308, 0.44], [0.272, 0.58], [0.204, 0.69], [0.186, 0.77], [0.212, 0.84],
    [0.248, 0.88], [0.232, 0.905],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), glass);
  group.add(body);

  // Le jus : même galbe, arrêté sous le goulot.
  const juiceProfile = [
    [0.015, 0.012], [0.2, 0.02], [0.262, 0.045], [0.288, 0.11], [0.3, 0.3],
    [0.29, 0.43], [0.256, 0.55], [0.015, 0.56],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const liquid = new THREE.Mesh(new THREE.LatheGeometry(juiceProfile, 56), juice);
  liquid.castShadow = true;
  group.add(liquid);

  const handlePts = [
    [0.3, 0.8], [0.44, 0.75], [0.49, 0.6], [0.44, 0.45], [0.31, 0.38],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handlePts), 48, 0.02, 10, false),
    glass,
  );
  group.add(handle);

  return group;
}

/* ------------------------------------------------------- petits reliefs */

function fineBump(THREE: Three): Texture {
  const c = canvas(256);
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(60,60,60,0.22)' : 'rgba(190,190,190,0.22)';
    g.beginPath();
    g.arc(Math.random() * 256, Math.random() * 256, 0.4 + Math.random() * 1.4, 0, Math.PI * 2);
    g.fill();
  }
  return dataTexture(THREE, c);
}

// Ombre douce « de contact » posée sous les aliments.
function blobTexture(THREE: Three): Texture {
  const c = canvas(256);
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 6, 128, 128, 124);
  grd.addColorStop(0, 'rgba(0,0,0,0.9)');
  grd.addColorStop(0.4, 'rgba(0,0,0,0.42)');
  grd.addColorStop(0.75, 'rgba(0,0,0,0.12)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return dataTexture(THREE, c);
}

/* ------------------------------------------------------------------ couteau */

function buildKnife(THREE: Three): Group {
  const knife = new THREE.Group();

  const steel = new THREE.MeshPhysicalMaterial({
    color: 0xe9edf0,
    metalness: 1,
    roughness: 0.14,
    envMapIntensity: 1.5,
    clearcoat: 0.3,
    clearcoatRoughness: 0.2,
  });
  const steelDark = new THREE.MeshStandardMaterial({ color: 0x8d959d, metalness: 1, roughness: 0.38, envMapIntensity: 1.1 });
  const handleMat = new THREE.MeshPhysicalMaterial({
    color: 0x2b1a14,
    metalness: 0.04,
    roughness: 0.46,
    clearcoat: 0.5,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.7,
  });

  // Lame de chef : dos droit, pointe courbée vers le bas, tranchant arrondi.
  const shape = new THREE.Shape();
  shape.moveTo(-1.36, 0.3);
  shape.lineTo(0.5, 0.3);
  shape.quadraticCurveTo(1.14, 0.26, 1.34, -0.04);
  shape.quadraticCurveTo(0.94, -0.31, 0.18, -0.335);
  shape.quadraticCurveTo(-0.6, -0.36, -0.88, -0.33);
  shape.lineTo(-1.36, -0.29);
  shape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 20,
  });
  bladeGeo.translate(0, 0, -0.02);
  const blade = new THREE.Mesh(bladeGeo, steel);
  blade.castShadow = true;
  knife.add(blade);

  // Bolster et manche.
  const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.11), steelDark);
  bolster.position.set(-1.4, 0.01, 0);
  bolster.castShadow = true;
  knife.add(bolster);

  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.108, 0.92, 10, 24), handleMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(-1.94, 0.01, 0);
  handle.castShadow = true;
  knife.add(handle);

  const rivetGeo = new THREE.CylinderGeometry(0.031, 0.031, 0.235, 14);
  for (let i = 0; i < 3; i++) {
    const rivet = new THREE.Mesh(rivetGeo, steelDark);
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(-1.62 - i * 0.32, 0.01, 0);
    knife.add(rivet);
  }

  return knife;
}

export type CutSceneHandle = { dispose: () => void };

export async function mountCutScene(host: HTMLElement): Promise<CutSceneHandle> {
  const [THREE, { RoundedBoxGeometry }, { RectAreaLightUniformsLib }] = await Promise.all([
    import('three'),
    import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
    import('three/examples/jsm/lights/RectAreaLightUniformsLib.js'),
  ]);

  RectAreaLightUniformsLib.init();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block', touchAction: 'pan-y' });
  host.style.userSelect = 'none';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  // Vue de trois-quarts : on voit le plat de la lame, les faces coupées de la
  // côtelette et la coupe du citron.
  const camTarget = new THREE.Vector3(-0.05, 0.34, 0);
  const camDir = new THREE.Vector3(4.4, 3.2, 6.6).normalize();
  let baseDist = 9;

  // Environnement de studio, généré (pas de HDRI externe) : reflets de l’acier,
  // lumière douce sur la viande.
  const envCanvas = document.createElement('canvas');
  envCanvas.width = 512;
  envCanvas.height = 256;
  const eg = envCanvas.getContext('2d')!;
  const envGrad = eg.createLinearGradient(0, 0, 0, 256);
  envGrad.addColorStop(0, '#fffaf0');
  envGrad.addColorStop(0.35, '#ffe9cc');
  envGrad.addColorStop(0.62, '#b08a66');
  envGrad.addColorStop(1, '#2c1e15');
  eg.fillStyle = envGrad;
  eg.fillRect(0, 0, 512, 256);
  eg.filter = 'blur(18px)';
  eg.fillStyle = 'rgba(255,255,255,0.95)';
  eg.fillRect(40, 12, 120, 54);
  eg.fillStyle = 'rgba(255,231,190,0.9)';
  eg.fillRect(330, 30, 130, 40);
  eg.filter = 'none';

  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(envTex);
  scene.environment = envRT.texture;

  scene.add(new THREE.HemisphereLight(0xfff3e2, 0x402c1e, 0.42));

  const key = new THREE.DirectionalLight(0xfff0d6, 2.15);
  key.position.set(3.6, 6.4, 4.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 22;
  key.shadow.camera.left = -4.6;
  key.shadow.camera.right = 4.6;
  key.shadow.camera.top = 4.6;
  key.shadow.camera.bottom = -4.6;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.012;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xffb077, 1.05);
  rim.position.set(-4.6, 2.8, -3.6);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xdfe9ff, 0.5);
  fill.position.set(-2.4, 3.4, 4.6);
  scene.add(fill);

  // Grandes sources douces : beaux reflets sur l’acier et la viande.
  const softKey = new THREE.RectAreaLight(0xfff1dc, 2.6, 5, 3.6);
  softKey.position.set(2.2, 3.9, 3.1);
  softKey.lookAt(0, 0.4, 0);
  scene.add(softKey);

  const softRim = new THREE.RectAreaLight(0xffc79a, 1.5, 3.8, 3);
  softRim.position.set(-3.2, 2.4, -2.2);
  softRim.lookAt(0, 0.4, 0);
  scene.add(softRim);

  /* ------------------------------------------------------------- matières */

  const wood = woodTextures(THREE);
  wood.map.repeat.set(1.25, 1);
  wood.bump.repeat.set(1.25, 1);
  wood.rough.repeat.set(1.25, 1);

  const boardMat = new THREE.MeshPhysicalMaterial({
    map: wood.map,
    bumpMap: wood.bump,
    bumpScale: 0.035,
    roughnessMap: wood.rough,
    roughness: 0.9,
    metalness: 0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.62,
    envMapIntensity: 0.45,
  });

  const meat = meatTextures(THREE);
  const meatMat = new THREE.MeshPhysicalMaterial({
    map: meat.map,
    bumpMap: meat.bump,
    bumpScale: 0.015,
    roughnessMap: meat.rough,
    roughness: 0.82,
    metalness: 0,
    clearcoat: 0.4,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.55,
    sheen: 0.35,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0xff9a8a),
  });

  const relief = fineBump(THREE);

  const fatMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4e6d2,
    bumpMap: relief,
    bumpScale: 0.01,
    roughness: 0.46,
    metalness: 0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.5,
  });

  const boneMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0e5d0,
    bumpMap: relief,
    bumpScale: 0.012,
    roughness: 0.42,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.55,
  });

  const shadowTex = blobTexture(THREE);
  const contactMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
    color: 0x2a1409,
  });

  /* ---------------------------------------------------------------- planchot */

  const board = new THREE.Mesh(
    new RoundedBoxGeometry(6, 0.28, 3.6, 6, 0.1),
    boardMat,
  );
  board.position.y = -0.14;
  board.castShadow = true;
  board.receiveShadow = true;
  scene.add(board);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.ShadowMaterial({ color: 0x1b0f06, opacity: 0.26 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.3;
  floor.receiveShadow = true;
  scene.add(floor);

  /* --------------------------------------------------------------- côtelette */

  const SLICE_W = 0.72;
  const SLICE_H = 0.58;
  const SLICE_D = 1.82;

  const steak = new THREE.Group();
  steak.position.set(-0.5, 0, 0.02);
  steak.rotation.y = -0.04;
  scene.add(steak);

  const sliceGeo = new RoundedBoxGeometry(SLICE_W - 0.006, SLICE_H, SLICE_D, 6, 0.095);
  const fatGeo = new RoundedBoxGeometry(SLICE_W - 0.02, 0.34, 0.16, 4, 0.055);
  const slices: Group[] = [];

  for (let i = 0; i < 4; i++) {
    const slice = new THREE.Group();
    slice.position.set((i - 1.5) * SLICE_W, 0, 0);
    slice.rotation.y = (i - 1.5) * 0.01;

    const flesh = new THREE.Mesh(sliceGeo, meatMat);
    flesh.position.y = SLICE_H / 2 + 0.004;
    flesh.castShadow = true;
    flesh.receiveShadow = true;
    slice.add(flesh);

    // Bande de gras le long du bord de la côtelette.
    const fat = new THREE.Mesh(fatGeo, fatMat);
    fat.position.set(0, 0.4, SLICE_D / 2 - 0.03);
    fat.castShadow = true;
    fat.receiveShadow = true;
    slice.add(fat);

    steak.add(slice);
    slices.push(slice);
  }

  // Os de côtelette, nettoyé, qui dépasse du bout.
  const bone = new THREE.Group();
  const boneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.112, 0.74, 28), boneMat);
  boneShaft.rotation.z = Math.PI / 2;
  boneShaft.position.set(-0.74, 0, 0);
  boneShaft.castShadow = true;
  bone.add(boneShaft);

  const boneKnob = new THREE.Mesh(new THREE.SphereGeometry(0.128, 26, 20), boneMat);
  boneKnob.scale.set(1, 0.94, 0.94);
  boneKnob.position.set(-1.1, 0, 0);
  boneKnob.castShadow = true;
  bone.add(boneKnob);

  // Anneau de gras à l’entrée de l’os.
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.042, 14, 28), fatMat);
  collar.rotation.y = Math.PI / 2;
  collar.position.set(-0.37, 0, 0);
  collar.castShadow = true;
  bone.add(collar);

  bone.position.set(0, 0.29, 0.48);
  slices[0].add(bone);

  // Ombre de contact sous la pièce.
  const steakShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.1), contactMat);
  steakShadow.rotation.x = -Math.PI / 2;
  steakShadow.position.set(0, 0.006, 0.03);
  steakShadow.renderOrder = 1;
  steakShadow.userData.noPick = true;
  steak.add(steakShadow);

  /* ------------------------------------------------------------------ citron */

  const LEMON_X = 2.15;
  const R = 0.4;
  const lemon = new THREE.Group();
  lemon.position.set(LEMON_X, 0, 0.08);
  scene.add(lemon);

  const peel = lemonPeelTextures(THREE);
  const peelMat = new THREE.MeshPhysicalMaterial({
    map: peel.map,
    bumpMap: peel.bump,
    bumpScale: 0.02,
    roughness: 0.52,
    metalness: 0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.6,
  });

  const faceMat = new THREE.MeshPhysicalMaterial({
    map: lemonFaceTexture(THREE),
    roughness: 0.28,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.9,
  });

  const halves: Group[] = [];

  for (const side of [-1, 1] as const) {
    const half = new THREE.Group();
    half.position.y = R * 1.08;

    const shellGeo = new THREE.SphereGeometry(R, 52, 36, 0, Math.PI);
    shellGeo.rotateY(side === 1 ? Math.PI / 2 : -Math.PI / 2);
    const shell = new THREE.Mesh(shellGeo, peelMat);
    shell.castShadow = true;
    shell.receiveShadow = true;
    half.add(shell);

    const faceGeo = new THREE.CircleGeometry(R * 0.985, 56);
    faceGeo.rotateY(side === 1 ? -Math.PI / 2 : Math.PI / 2);
    half.add(new THREE.Mesh(faceGeo, faceMat));

    half.scale.set(1, 1.09, 1.03);
    lemon.add(half);
    halves.push(half);
  }

  // Deux pépins sur la face coupée de la moitié avant.
  const seedMat = new THREE.MeshPhysicalMaterial({ color: 0xf5eccb, roughness: 0.3, clearcoat: 0.6 });
  for (let i = 0; i < 2; i++) {
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), seedMat);
    seed.scale.set(1, 0.5, 1.5);
    seed.position.set(-0.012, 0.16 - i * 0.12, -0.15 + i * 0.1);
    seed.rotation.y = 0.5;
    halves[1].add(seed);
  }

  const lemonShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.05), contactMat);
  lemonShadow.rotation.x = -Math.PI / 2;
  lemonShadow.position.set(0, 0.006, 0);
  lemonShadow.renderOrder = 1;
  lemonShadow.userData.noPick = true;
  lemon.add(lemonShadow);

  /* --------------------------------------------------- pastèque et tomates */

  const melonMats: MelonMats = {
    face: new THREE.MeshPhysicalMaterial({
      map: melonFleshTexture(THREE),
      roughness: 0.3,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMapIntensity: 0.9,
    }),
    side: new THREE.MeshPhysicalMaterial({
      color: 0xd93a55,
      roughness: 0.42,
      metalness: 0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.7,
    }),
    pith: new THREE.MeshPhysicalMaterial({
      color: 0xeaf0cd,
      bumpMap: relief,
      bumpScale: 0.006,
      roughness: 0.62,
      metalness: 0,
      clearcoat: 0.25,
      clearcoatRoughness: 0.5,
      envMapIntensity: 0.45,
    }),
    skin: new THREE.MeshPhysicalMaterial({
      color: 0x35702f,
      bumpMap: relief,
      bumpScale: 0.012,
      roughness: 0.44,
      metalness: 0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.32,
      envMapIntensity: 0.55,
    }),
  };

  // Trois tranches déjà coupées, alignées devant la côtelette : l’écorce fait
  // face à la caméra, la chair reste visible sur le dessus.
  const melonLayout: [number, number, number, number][] = [
    [-0.85, 1.12, Math.PI - 0.12, 1],
    [0.42, 1.2, Math.PI + 0.06, 0.92],
    [1.62, 1.08, Math.PI - 0.2, 0.84],
  ];
  const melonSlices: Group[] = [];
  const melonHalves: { a: Group; b: Group }[] = [];
  for (const [x, z, rot, s] of melonLayout) {
    // Deux moitiés accolées : la lame peut les séparer pour de vrai.
    const slice = new THREE.Group();
    const a = buildMelonSlice(THREE, melonMats, s, Math.PI / 2, Math.PI);
    const b = buildMelonSlice(THREE, melonMats, s, 0, Math.PI / 2);
    slice.add(a, b);
    slice.position.set(x, 0.004, z);
    slice.rotation.y = rot;
    scene.add(slice);
    melonSlices.push(slice);
    melonHalves.push({ a, b });
  }

  const tomatoSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xcf1f2c,
    roughness: 0.2,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    envMapIntensity: 0.95,
    bumpMap: relief,
    bumpScale: 0.006,
  });
  const tomatoFleshMat = new THREE.MeshPhysicalMaterial({
    map: tomatoFaceTexture(THREE),
    roughness: 0.26,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 0.8,
  });
  const calyxMat = new THREE.MeshPhysicalMaterial({
    color: 0x4a7a2f,
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.5,
  });

  // Deux tomates coupées et une entière, à gauche de la pastèque.
  const tomatoLayout: [number, number, number, boolean, number][] = [
    [-1.85, 1.2, 0.145, true, 0.5],
    [-1.62, 1.46, 0.13, true, 1.2],
    [-2.3, 1.3, 0.15, false, 0.9],
  ];
  // Trait de lame laissé sur une face déjà coupée.
  const scoreMat = new THREE.MeshPhysicalMaterial({ color: 0x74191f, roughness: 0.48, metalness: 0 });

  type TomatoExtra = { split?: { a: Group; b: Group }; score?: Mesh };
  const tomatoes: Group[] = [];
  const tomatoExtras: TomatoExtra[] = [];
  for (const [x, z, r, isHalf, rot] of tomatoLayout) {
    let tomato: Group;
    let extra: TomatoExtra = {};
    if (isHalf) {
      tomato = buildTomatoHalf(THREE, r, tomatoSkinMat, tomatoFleshMat);
      const score = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, 0.006, 0.016), scoreMat);
      score.position.y = r + 0.001;
      score.visible = false;
      score.userData.noPick = true;
      tomato.add(score);
      extra = { score };
    } else {
      const split = buildTomatoSplit(THREE, r, tomatoSkinMat, calyxMat, tomatoFleshMat);
      tomato = split.group;
      extra = { split: { a: split.a, b: split.b } };
    }
    tomato.position.set(x, 0.004, z);
    tomato.rotation.y = rot;
    scene.add(tomato);
    tomatoes.push(tomato);
    tomatoExtras.push(extra);
  }

  /* ------------------------------------------- carafe et ananas qui flottent */

  const pineappleMat = new THREE.MeshPhysicalMaterial({
    map: pineappleTexture(THREE),
    roughness: 0.3,
    metalness: 0,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.85,
    sheen: 0.45,
    sheenColor: new THREE.Color(0xfff2b0),
    sheenRoughness: 0.55,
  });
  const pineappleSideMat = new THREE.MeshPhysicalMaterial({
    color: 0xf3c03c,
    roughness: 0.34,
    metalness: 0,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.8,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.04,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2,
    side: THREE.DoubleSide,
  });
  const juiceMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0b32a,
    roughness: 0.18,
    metalness: 0,
    transparent: true,
    opacity: 0.95,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.1,
    side: THREE.DoubleSide,
  });

  const carafe = buildCarafe(THREE, glassMat, juiceMat);
  carafe.scale.setScalar(1.55);
  const carafeBaseY = 0.95;
  carafe.position.set(2.7, carafeBaseY, -0.85);
  scene.add(carafe);

  // Éclats d’ananas en orbite autour du planchot.
  type Floater = { mesh: Group; phase: number; speed: number; rx: number; rz: number; y: number; bob: number };
  const floaters: Floater[] = [];
  const floaterPlan: [number, number, 'ring' | 'chunk', number][] = [
    [0.55, 1.72, 'ring', 1],
    [1.5, 2.06, 'chunk', 0.95],
    [2.6, 1.58, 'chunk', 1.1],
    [3.7, 1.92, 'ring', 0.86],
    [4.7, 1.66, 'chunk', 1],
    [5.6, 2.12, 'chunk', 0.82],
  ];
  for (const [phase, y, kind, s] of floaterPlan) {
    const mesh = kind === 'ring'
      ? buildPineappleRing(THREE, pineappleMat, pineappleSideMat, s)
      : buildPineappleChunk(THREE, pineappleMat, pineappleSideMat, s);
    mesh.position.set(Math.cos(phase) * 3.4, y, Math.sin(phase) * 2.4);
    scene.add(mesh);
    floaters.push({ mesh, phase, speed: 0.11, rx: 3.4, rz: 2.4, y, bob: 0.8 + (phase % 1) * 0.5 });
  }

  /* ------------------------------------------------------- poivre et sel */

  const pepperGeo = new THREE.IcosahedronGeometry(0.048, 2);
  const pepperMat = new THREE.MeshPhysicalMaterial({
    color: 0x3a2317,
    roughness: 0.36,
    metalness: 0.02,
    bumpMap: relief,
    bumpScale: 0.01,
    clearcoat: 0.5,
    clearcoatRoughness: 0.35,
  });
  const pepperSpots: [number, number, number][] = [
    [-2.4, 0.92, 1], [-2.5, 1.52, 0.85], [-2.55, 0.42, 0.9],
    [1.15, -1.15, 0.9], [1.55, -0.95, 1.05], [2.6, -0.7, 0.9],
    [0.62, -1.32, 0.8], [-2.72, -0.35, 0.85],
  ];
  for (const [x, z, s] of pepperSpots) {
    const p = new THREE.Mesh(pepperGeo, pepperMat);
    p.position.set(x, 0.046, z);
    p.scale.setScalar(s);
    p.rotation.set(Math.random(), Math.random(), Math.random());
    p.castShadow = true;
    scene.add(p);
  }

  const saltMat = new THREE.MeshPhysicalMaterial({ color: 0xfffdf6, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 });
  const saltGeo = new THREE.BoxGeometry(0.026, 0.012, 0.026);
  for (let i = 0; i < 14; i++) {
    const flake = new THREE.Mesh(saltGeo, saltMat);
    flake.position.set(-2.6 + Math.random() * 5.3, 0.008, -1.4 + Math.random() * 2.9);
    flake.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
    scene.add(flake);
  }

  /* --------------------------------------------------------------- couteau */

  const knifePivot = new THREE.Group();
  knifePivot.rotation.y = -Math.PI / 2;
  const knifeTilt = new THREE.Group();
  knifeTilt.add(buildKnife(THREE));
  knifePivot.add(knifeTilt);
  scene.add(knifePivot);

  /* --------------------------------------------------- objets manipulables */

  // Chaque objet déplaçable est emballé dans un « grip » à l’origine : on
  // déplace le grip, et l’animation interne continue comme si de rien n’était.
  const pickables: Mesh[] = [];
  const makeGrip = (obj: Group) => {
    const parent = obj.parent;
    if (!parent) return null;
    const grip = new THREE.Group();
    grip.userData.grip = true;
    parent.add(grip);
    grip.add(obj);
    obj.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh && !o.userData.noPick) pickables.push(mesh);
    });
    return grip;
  };

  const steakGrip = makeGrip(steak)!;
  const lemonGrip = makeGrip(lemon)!;
  const melonGrips = melonSlices.map((s) => makeGrip(s)!);
  const tomatoGrips = tomatoes.map((t) => makeGrip(t)!);
  makeGrip(carafe);
  floaters.forEach((f) => makeGrip(f.mesh));
  const knifeGrip = makeGrip(knifePivot)!;

  /* ---------------------------------------------------- découpe adaptative */

  // Le couteau ne suit plus un plan fixe : il repère l’ingrédient le plus
  // proche posé devant lui, se place juste au-dessus, descend, tranche, puis
  // passe au suivant. Chaque ingrédient a son propre niveau de coupe : on peut
  // donc déplacer n’importe quoi, le couteau coupe ce qu’on met devant lui.

  const HOVER = 1.52;
  const CUT_Y = 0.34;
  const SPEED = 2.7;
  const DUR = { hover: 0.2, cut: 0.8, lift: 0.3 };

  type CutTarget = {
    grip: Group;
    cx: number; // centre de l’ingrédient, dans le repère du grip
    cz: number;
    passX: number[]; // décalage en x de chaque passe
    passes: number;
    done: number;
    level: number; // niveau visé (0 → passes)
    shown: number; // niveau affiché, lissé
    apply: (v: number) => void;
  };

  const targets: CutTarget[] = [];
  const addTarget = (t: Omit<CutTarget, 'done' | 'level' | 'shown'>) => {
    targets.push({ ...t, done: 0, level: 0, shown: 0 });
  };

  // Côtelette : trois passes, chacune entre deux tranches.
  addTarget({
    grip: steakGrip,
    cx: steak.position.x,
    cz: steak.position.z,
    passX: [-0.72, 0, 0.72],
    passes: 3,
    apply: (v) => {
      const offs = [0, 0, 0, 0];
      for (let i = 0; i < 3; i++) {
        const p = smooth(clamp01(v - i));
        for (let j = 0; j < 4; j++) offs[j] += (j <= i ? -0.065 : 0.065) * p;
      }
      slices.forEach((s, j) => {
        s.position.x = (j - 1.5) * SLICE_W + offs[j];
        s.position.z = 0;
        s.rotation.set(0, (j - 1.5) * 0.01, 0);
      });
    },
  });

  // Citron : une passe, les deux moitiés s’écartent.
  addTarget({
    grip: lemonGrip,
    cx: lemon.position.x,
    cz: lemon.position.z,
    passX: [0],
    passes: 1,
    apply: (v) => {
      const open = smooth(clamp01(v));
      halves[0].position.x = -0.3 * open;
      halves[1].position.x = 0.3 * open;
      halves[0].position.z = -0.16 * open;
      halves[1].position.z = 0.09 * open;
      halves[0].rotation.y = -0.17 * open;
      halves[1].rotation.y = 0.17 * open;
    },
  });

  // Tranches de pastèque : chacune est faite de deux moitiés.
  melonHalves.forEach((h, i) => {
    addTarget({
      grip: melonGrips[i],
      cx: melonSlices[i].position.x,
      cz: melonSlices[i].position.z,
      passX: [0],
      passes: 1,
      apply: (v) => {
        const p = smooth(clamp01(v));
        h.a.position.x = -0.05 * p;
        h.a.rotation.z = 0.025 * p;
        h.b.position.x = 0.05 * p;
        h.b.rotation.z = -0.025 * p;
      },
    });
  });

  // Tomates : celle qui est entière se fend en deux, les moitiés déjà coupées
  // reçoivent un trait de lame net.
  tomatoes.forEach((tomato, i) => {
    const extra = tomatoExtras[i];
    addTarget({
      grip: tomatoGrips[i],
      cx: tomato.position.x,
      cz: tomato.position.z,
      passX: [0],
      passes: 1,
      apply: (v) => {
        const p = smooth(clamp01(v));
        if (extra.split) {
          extra.split.a.position.x = -0.045 * p;
          extra.split.a.rotation.z = 0.03 * p;
          extra.split.b.position.x = 0.045 * p;
          extra.split.b.rotation.z = -0.03 * p;
        } else if (extra.score) {
          extra.score.visible = p > 0.015;
          extra.score.scale.x = Math.max(0.001, p);
        }
      },
    });
  });

  // Position de la lame pour une passe donnée, dans le repère du couteau.
  const axisX = (t: CutTarget, pass: number) =>
    t.grip.position.x + t.cx + t.passX[Math.min(pass, t.passX.length - 1)] - knifeGrip.position.x;
  const axisZ = (t: CutTarget) => t.grip.position.z + t.cz - knifeGrip.position.z;

  const nextTarget = () => {
    let best: CutTarget | null = null;
    let bestD = Infinity;
    for (const t of targets) {
      if (t.done >= t.passes) continue;
      const d = Math.hypot(axisX(t, t.done) - knife.x, (axisZ(t) - knife.z) * 1.4);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  };

  let held: Group | null = null;

  const knife = {
    phase: 'idle' as 'idle' | 'travel' | 'hover' | 'cut' | 'lift' | 'reset',
    t: 0,
    x: 0.18,
    z: 0,
    pass: 0,
    ax: 0,
    az: 0,
    pause: 0,
    target: null as CutTarget | null,
  };

  let knifeY = HOVER;
  let knifeZ = 0;
  let firstPose = true;

  const step = (dt: number) => {
    const k = knife;
    k.t += dt;
    if (k.pause > 0) k.pause = Math.max(0, k.pause - dt);

    // L’ingrédient visé a-t-il été déplacé pendant qu’on le visait ?
    if (k.target && (Math.abs(axisX(k.target, k.pass) - k.ax) > 0.3 || Math.abs(axisZ(k.target) - k.az) > 0.3)) {
      // On a retiré l’ingrédient : la lame remonte sans avoir coupé.
      if (k.phase === 'cut') k.target.level = k.target.done;
      k.target = null;
      k.phase = 'lift';
      k.t = 0;
    }

    if (held === knifeGrip) {
      // Le manche est dans la main : la lame ne travaille pas.
      k.target = null;
      k.phase = 'idle';
      k.t = 0;
      k.pause = 0.5;
      return;
    }

    switch (k.phase) {
      case 'idle': {
        if (k.pause > 0) break;
        const next = nextTarget();
        if (next) {
          k.target = next;
          k.pass = Math.min(next.done, next.passes - 1);
          k.ax = axisX(next, k.pass);
          k.az = axisZ(next);
          k.phase = 'travel';
          k.t = 0;
        } else if (targets.every((t) => t.done >= t.passes) && k.t > 1.6) {
          // Tout est tranché : on respire, puis la scène se réarme.
          for (const t of targets) {
            t.done = 0;
            t.level = 0;
          }
          k.phase = 'reset';
          k.t = 0;
        }
        break;
      }
      case 'reset':
        if (k.t > 0.8) {
          k.phase = 'idle';
          k.t = 0;
        }
        break;
      case 'travel': {
        const d = Math.hypot(k.ax - k.x, k.az - k.z);
        const move = SPEED * dt;
        if (d <= move || d < 0.01) {
          k.x = k.ax;
          k.z = k.az;
          k.phase = 'hover';
          k.t = 0;
        } else {
          k.x += ((k.ax - k.x) / d) * move;
          k.z += ((k.az - k.z) / d) * move;
        }
        break;
      }
      case 'hover':
        if (k.t >= DUR.hover) {
          k.phase = 'cut';
          k.t = 0;
        }
        break;
      case 'cut': {
        const t = k.target;
        if (!t) {
          k.phase = 'lift';
          k.t = 0;
          break;
        }
        const p = clamp01(k.t / DUR.cut);
        t.level = t.done + smooth(p);
        if (p >= 1) {
          t.done = Math.min(t.passes, t.done + 1);
          t.level = t.done;
          k.phase = 'lift';
          k.t = 0;
        }
        break;
      }
      case 'lift':
        if (k.t >= DUR.lift) {
          k.phase = 'idle';
          k.t = 0;
          k.target = null;
        }
        break;
    }
  };

  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  // Temps continu, indépendant de la boucle de la découpe : les objets qui
  // flottent ne sautent pas au redémarrage du cycle.
  let flow = 0;

  const update = (dt: number) => {
    // ---- Couteau : il se place, descend et scie selon sa phase.
    const k = knife;
    const kx = k.x;
    const kz = k.z;
    let ky = HOVER;
    let saw = 0;
    let tilt = -0.05;

    if (k.phase === 'cut') {
      const p = clamp01(k.t / DUR.cut);
      ky = lerp(HOVER, CUT_Y, easeInOut(Math.min(1, p * 1.6)));
      saw = Math.sin(p * Math.PI * 10) * 0.06 * (1 - p * 0.4);
      tilt = -0.05 - 0.02 * Math.sin(p * Math.PI);
    } else if (k.phase === 'lift') {
      ky = lerp(CUT_Y, HOVER, easeInOut(clamp01(k.t / DUR.lift)));
    } else if (k.phase === 'idle' && !held) {
      ky = HOVER + Math.sin(flow * 1.7) * 0.03;
      tilt = -0.05 - Math.sin(flow * 1.1) * 0.015;
    } else {
      ky = HOVER + Math.sin(flow * 2.1) * 0.015;
    }
    if (held) ky = HOVER + Math.sin(flow * 1.4) * 0.02;

    // Léger lissage : la lame monte, descend et glisse sans à-coup, même quand
    // on retire ou ramène un ingrédient sous elle.
    if (firstPose) {
      knifeY = ky;
      knifeZ = kz;
      firstPose = false;
    } else {
      knifeY += (ky - knifeY) * Math.min(1, dt * 14);
      knifeZ += (kz - knifeZ) * Math.min(1, dt * 12);
    }
    knifePivot.position.set(kx, knifeY, knifeZ);
    knifeTilt.position.x = saw;
    knifeTilt.rotation.z = tilt;

    // ---- Niveaux de coupe : lissés, puis appliqués à chaque ingrédient.
    let sum = 0;
    let total = 0;
    for (const tr of targets) {
      tr.shown += (tr.level - tr.shown) * Math.min(1, dt * 9);
      if (Math.abs(tr.level - tr.shown) < 0.002) tr.shown = tr.level;
      tr.apply(tr.shown);
      sum += tr.shown;
      total += tr.passes;
    }
    const spread = total ? smooth(clamp01(sum / total)) : 0;

    // ---- Carafe de jus et éclats d’ananas : ils flottent.
    carafe.position.y = carafeBaseY + Math.sin(flow * 0.9) * 0.045;
    carafe.rotation.y = Math.sin(flow * 0.3) * 0.5;
    carafe.rotation.z = Math.sin(flow * 0.7 + 1.1) * 0.02;

    for (const f of floaters) {
      const a = f.phase + flow * f.speed;
      f.mesh.position.set(
        Math.cos(a) * f.rx,
        f.y + Math.sin(flow * f.bob + f.phase) * 0.08,
        Math.sin(a) * f.rz,
      );
      f.mesh.rotation.set(
        Math.sin(flow * 0.6 + f.phase) * 0.28,
        a * 1.6 + f.phase,
        Math.cos(flow * 0.5 + f.phase) * 0.22,
      );
    }

    // ---- Caméra : léger balancement + parallaxe à la souris.
    pointer.x += (target.x - pointer.x) * 0.055;
    pointer.y += (target.y - pointer.y) * 0.055;
    const dist = baseDist * (1 - 0.03 * spread);
    camera.position.copy(camDir).multiplyScalar(dist).add(camTarget);
    camera.position.x += Math.sin(flow * 0.5) * 0.08 + pointer.x * 0.36;
    camera.position.y += -pointer.y * 0.16;
    camera.lookAt(camTarget);
  };

  const fit = () => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const halfFov = (camera.fov * Math.PI) / 360;
    const needW = 8.55;
    const needH = 5.7;
    const dH = needH / 2 / Math.tan(halfFov);
    const dW = needW / 2 / (Math.tan(halfFov) * camera.aspect);
    baseDist = Math.max(dH, dW);
    camera.updateProjectionMatrix();
  };

  fit();
  camera.position.copy(camDir).multiplyScalar(baseDist).add(camTarget);

  let raf = 0;
  let running = false;
  let onScreen = false;
  let pageOpen = !document.hidden;
  let lastFrame = 0;

  const paint = () => {
    update(0);
    renderer.render(scene, camera);
  };

  const draw = (now: number) => {
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;
    lastFrame = now;
    flow += dt;
    step(dt);
    update(dt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(draw);
  };

  const start = () => {
    if (still || running) return;
    running = true;
    lastFrame = performance.now();
    paint();
    raf = requestAnimationFrame(draw);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  // La scène démarre d’elle-même au montage et se relance seule : entrée dans
  // le champ (un peu avant, pour qu’elle tourne déjà quand on arrive), retour
  // sur l’onglet, focus de la fenêtre, restauration depuis le cache.
  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen && pageOpen) start();
    else stop();
  }, { threshold: 0, rootMargin: '260px 0px' });
  io.observe(host);

  const resume = () => {
    pageOpen = !document.hidden;
    if (pageOpen) start();
    else stop();
  };
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('focus', resume);
  window.addEventListener('pageshow', resume);

  /* ------------------------------------------------------- glisser-déposer */

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const dragPlane = new THREE.Plane();
  const hitPoint = new THREE.Vector3();
  const grabPoint = new THREE.Vector3();
  const grabGrip = new THREE.Vector3();
  const dragNormal = new THREE.Vector3(0, 1, 0);
  let dragging: Group | null = null;

  const aim = (clientX: number, clientY: number) => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    return true;
  };

  const pickAt = (clientX: number, clientY: number): Group | null => {
    if (!aim(clientX, clientY)) return null;
    const hits = raycaster.intersectObjects(pickables, false);
    if (!hits.length) return null;
    let o: import('three').Object3D | null = hits[0].object;
    while (o && !o.userData.grip) o = o.parent;
    return o ? (o as Group) : null;
  };

  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const grip = pickAt(e.clientX, e.clientY);
    if (!grip) return;
    const box = new THREE.Box3().setFromObject(grip);
    const y = (box.min.y + box.max.y) / 2;
    dragPlane.setFromNormalAndCoplanarPoint(dragNormal, new THREE.Vector3(0, y, 0));
    if (!raycaster.ray.intersectPlane(dragPlane, grabPoint)) return;
    grabGrip.copy(grip.position);
    dragging = grip;
    held = grip;
    host.style.cursor = 'grabbing';
    try {
      host.setPointerCapture(e.pointerId);
    } catch {
      /* capture non disponible : le glisser marche quand même */
    }
  };

  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;

    if (dragging) {
      if (aim(e.clientX, e.clientY) && raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
        const nx = grabGrip.x + (hitPoint.x - grabPoint.x);
        const nz = grabGrip.z + (hitPoint.z - grabPoint.z);
        dragging.position.x = Math.max(-4.6, Math.min(4.6, nx));
        dragging.position.z = Math.max(-3.4, Math.min(3.4, nz));
      }
      return;
    }

    target.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    target.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    host.style.cursor = pickAt(e.clientX, e.clientY) ? 'grab' : '';
  };

  const onUp = (e: PointerEvent) => {
    if (!dragging) return;
    if (held === knifeGrip) {
      knife.target = null;
      knife.phase = 'idle';
      knife.t = 0;
      knife.pause = 0.6;
    }
    held = null;
    dragging = null;
    host.style.cursor = '';
    try {
      host.releasePointerCapture(e.pointerId);
    } catch {
      /* rien à relâcher */
    }
  };

  const onLeave = () => {
    target.x = 0;
    target.y = 0;
    if (!dragging) host.style.cursor = '';
  };

  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('pointercancel', onUp);
  host.addEventListener('pointerleave', onLeave);

  const ro = new ResizeObserver(() => {
    fit();
    if (still) paint();
  });
  ro.observe(host);

  // Première image immédiate, avant même l’entrée dans l’écran.
  paint();
  start();

  return {
    dispose() {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
      window.removeEventListener('pageshow', resume);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onUp);
      host.removeEventListener('pointerleave', onLeave);
      host.style.cursor = '';

      scene.traverse((o) => {
        const mesh = o as Mesh;
        mesh.geometry?.dispose();
        const mats = mesh.material
          ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material])
          : [];
        for (const mat of mats) {
          const withMaps = mat as unknown as Record<string, Texture | null>;
          for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'bumpMap']) {
            withMaps[k]?.dispose();
          }
          mat.dispose();
        }
      });

      envRT.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
