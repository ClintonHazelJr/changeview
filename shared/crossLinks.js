/**
 * "Also by Clinton Hazel Jr" links to the sister sites.
 * Used by the React footer and by the server-rendered shell (api/_seo.js).
 */
const COPY = {
  en: { lead: 'Also by Clinton Hazel Jr:', qaster: 'leadership coaching', ori: 'co-parenting app', besties: 'close friends app' },
  es: { lead: 'También de Clinton Hazel Jr:', qaster: 'coaching de liderazgo', ori: 'app de coparentalidad', besties: 'app para amigos cercanos' },
  pt: { lead: 'Também de Clinton Hazel Jr:', qaster: 'coaching de liderança', ori: 'app de coparentalidade', besties: 'app para amigos próximos' },
};

const URLS = {
  en: { qaster: 'https://qaster.co', ori: 'https://helloori.ai', besties: 'https://bestfriendsforever.co' },
  es: { qaster: 'https://qaster.co', ori: 'https://helloori.ai/es/', besties: 'https://bestfriendsforever.co/es/' },
  pt: { qaster: 'https://qaster.co', ori: 'https://helloori.ai', besties: 'https://bestfriendsforever.co' },
};

const NAMES = { qaster: 'Qaster', ori: 'Ori', besties: 'Besties' };

export function crossLinks(lang = 'en') {
  const l = COPY[lang] ? lang : 'en';
  return {
    lead: COPY[l].lead,
    items: ['qaster', 'ori', 'besties'].map((k) => ({ name: NAMES[k], href: URLS[l][k], desc: COPY[l][k] })),
  };
}

export function crossLinksHtml(lang = 'en') {
  const { lead, items } = crossLinks(lang);
  return `<footer><p>${lead} ${items.map((i) => `<a href="${i.href}">${i.name}</a> (${i.desc})`).join(' · ')}</p></footer>`;
}
