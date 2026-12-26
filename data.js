/**
 * Cosmic Portal — Universe Wallpaper Data Model
 * Strictly curated regions of the observable universe.
 *
 * Add new planets, moons, nebulae, galaxies, or deep-space objects
 * by appending to COSMIC_WALLPAPERS and linking `nextId`.
 */

export const REMOTE_BASE =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P';

export const REMOTE_ASSETS = {
  MARS_BG: `${REMOTE_BASE}/3c83091e-4046-4fd6-adbb-2edb728be79a.mp4`,
  TO_EARTH: `${REMOTE_BASE}/fc3ded42-e845-41f3-a830-5cab512d79cd.mp4`,
  TO_VENUS: `${REMOTE_BASE}/b30f64d9-1637-477a-83df-d0fc6461a422.mp4`,
  TO_MARS: `${REMOTE_BASE}/5fc5651c-3b5d-4171-b507-87f7e635d1b4.mp4`,
  MERCURY: `${REMOTE_BASE}/d6fb8b6b-c15e-4aaa-9cf7-45bbb5e33372.jpg`,
  LOGO: './assets/logo.svg',
};

export const SECTORS = ['All', 'Solar System', 'Nebulae', 'Galaxies', 'Deep Space'];

export const COSMIC_WALLPAPERS = [
  {
    id: 'mars',
    title: 'MARS',
    label: 'Mars',
    sector: 'Solar System',
    indexNumber: '[01]',
    type: 'live',
    previewMedia: REMOTE_ASSETS.MARS_BG,
    fullResMedia: REMOTE_ASSETS.MARS_BG,
    transitionVideo: REMOTE_ASSETS.TO_MARS,
    fallbackAccent: '#8d3f22',
    shortSpecs: [
      { label: 'Distance', value: '225M km' },
      { label: 'Orbital Year', value: '687 Earth Days' },
      { label: 'Atmosphere', value: 'CO₂ · −63°C' },
    ],
    nextId: 'earth',
    fileName: 'cosmic-portal-mars-live.mp4',
  },
  {
    id: 'earth',
    title: 'EARTH',
    label: 'Earth',
    sector: 'Solar System',
    indexNumber: '[02]',
    type: 'live',
    previewMedia: REMOTE_ASSETS.TO_EARTH,
    fullResMedia: REMOTE_ASSETS.TO_EARTH,
    transitionVideo: REMOTE_ASSETS.TO_EARTH,
    fallbackAccent: '#1f5388',
    shortSpecs: [
      { label: 'Distance', value: '149.6M km' },
      { label: 'Orbital Year', value: '365.25 Days' },
      { label: 'Atmosphere', value: 'N₂ · O₂ · 15°C' },
    ],
    nextId: 'venus',
    fileName: 'cosmic-portal-earth-live.mp4',
  },
  {
    id: 'venus',
    title: 'VENUS',
    label: 'Venus',
    sector: 'Solar System',
    indexNumber: '[03]',
    type: 'live',
    previewMedia: REMOTE_ASSETS.TO_VENUS,
    fullResMedia: REMOTE_ASSETS.TO_VENUS,
    transitionVideo: REMOTE_ASSETS.TO_VENUS,
    fallbackAccent: '#9b713d',
    shortSpecs: [
      { label: 'Distance', value: '108.2M km' },
      { label: 'Orbital Year', value: '225 Earth Days' },
      { label: 'Atmosphere', value: 'CO₂ · 465°C' },
    ],
    nextId: 'mercury',
    fileName: 'cosmic-portal-venus-live.mp4',
  },
  {
    id: 'mercury',
    title: 'MERCURY',
    label: 'Mercury',
    sector: 'Solar System',
    indexNumber: '[04]',
    type: 'still',
    previewMedia: REMOTE_ASSETS.MERCURY,
    fullResMedia: REMOTE_ASSETS.MERCURY,
    transitionVideo: null,
    fallbackAccent: '#5f5b56',
    shortSpecs: [
      { label: 'Distance', value: '57.9M km' },
      { label: 'Orbital Year', value: '88 Earth Days' },
      { label: 'Surface', value: 'Exosphere · 167°C' },
    ],
    nextId: 'saturn-rings',
    fileName: 'cosmic-portal-mercury.jpg',
  },
  {
    id: 'saturn-rings',
    title: 'SATURN RINGS',
    label: 'Saturn Rings',
    sector: 'Solar System',
    indexNumber: '[05]',
    type: 'still',
    previewMedia: './assets/saturn-rings.jpg',
    fullResMedia: './assets/saturn-rings.jpg',
    transitionVideo: null,
    fallbackAccent: '#b09a75',
    shortSpecs: [
      { label: 'Distance', value: '1.43B km' },
      { label: 'Orbital Year', value: '29.4 Years' },
      { label: 'Composition', value: 'Ice · −139°C' },
    ],
    nextId: 'orion-nebula',
    fileName: 'cosmic-portal-saturn-rings.jpg',
  },
  {
    id: 'orion-nebula',
    title: 'ORION NEBULA',
    label: 'Orion Nebula',
    sector: 'Nebulae',
    indexNumber: '[06]',
    type: 'still',
    previewMedia: './assets/orion-nebula.jpg',
    fullResMedia: './assets/orion-nebula.jpg',
    transitionVideo: null,
    fallbackAccent: '#7d3a4b',
    shortSpecs: [
      { label: 'Distance', value: '1,344 ly' },
      { label: 'Catalog', value: 'Emission · M42' },
      { label: 'Region', value: 'H II · 10,000 K' },
    ],
    nextId: 'andromeda',
    fileName: 'cosmic-portal-orion-nebula.jpg',
  },
  {
    id: 'andromeda',
    title: 'ANDROMEDA',
    label: 'Andromeda',
    sector: 'Galaxies',
    indexNumber: '[07]',
    type: 'still',
    previewMedia: './assets/andromeda.jpg',
    fullResMedia: './assets/andromeda.jpg',
    transitionVideo: null,
    fallbackAccent: '#485d7e',
    shortSpecs: [
      { label: 'Distance', value: '2.54M ly' },
      { label: 'Type', value: 'Spiral · M31' },
      { label: 'Span', value: '1T Stars · 152k ly' },
    ],
    nextId: 'event-horizon',
    fileName: 'cosmic-portal-andromeda.jpg',
  },
  {
    id: 'event-horizon',
    title: 'EVENT HORIZON',
    label: 'Event Horizon',
    sector: 'Deep Space',
    indexNumber: '[08]',
    type: 'still',
    previewMedia: './assets/event-horizon.jpg',
    fullResMedia: './assets/event-horizon.jpg',
    transitionVideo: null,
    fallbackAccent: '#a35d28',
    shortSpecs: [
      { label: 'Distance', value: '55M ly' },
      { label: 'Object', value: 'Singularity · M87*' },
      { label: 'Mass', value: '6.5B M☉ · Disk' },
    ],
    nextId: 'mars',
    fileName: 'cosmic-portal-event-horizon.jpg',
  },
];

export function getWallpaperById(id) {
  return COSMIC_WALLPAPERS.find((item) => item.id === id) || COSMIC_WALLPAPERS[0];
}

export function getSectorList(sector) {
  if (!sector || sector === 'All') return COSMIC_WALLPAPERS;
  const filtered = COSMIC_WALLPAPERS.filter((item) => item.sector === sector);
  return filtered.length ? filtered : COSMIC_WALLPAPERS;
}

export function getNextWallpaper(currentId, sector = 'All') {
  const current = getWallpaperById(currentId);
  if (sector && sector !== 'All') {
    const list = getSectorList(sector);
    const idx = list.findIndex((item) => item.id === currentId);
    if (list.length > 1 && idx !== -1) {
      return list[(idx + 1) % list.length];
    }
  }
  return getWallpaperById(current.nextId);
}

export function getPrevWallpaper(currentId, sector = 'All') {
  const list = getSectorList(sector);
  const idx = list.findIndex((item) => item.id === currentId);
  if (list.length > 1 && idx !== -1) {
    return list[(idx - 1 + list.length) % list.length];
  }
  const allIdx = COSMIC_WALLPAPERS.findIndex((item) => item.id === currentId);
  return COSMIC_WALLPAPERS[(allIdx - 1 + COSMIC_WALLPAPERS.length) % COSMIC_WALLPAPERS.length];
}
