/**
 * Generates one cover image per quiz into public/quiz-covers/<slug>.svg.
 *
 * Each cover combines the category's colours, a background pattern, a topic icon and a
 * short label, so every quiz gets a unique image that says what it is about.
 * The list of covers lives in scripts/quiz-covers.json: add a line there for a new quiz
 * and run `npm run covers`. The backend stores "/quiz-covers/<slug>.svg" as the thumbnail.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'quiz-covers');
const spec = JSON.parse(readFileSync(join(ROOT, 'scripts', 'quiz-covers.json'), 'utf8'));

const WIDTH = 1200;
const HEIGHT = 675;
const FONT = "'Hind Siliguri','Noto Sans Bengali','Nirmala UI','Segoe UI',Arial,sans-serif";

// Topics Ant Design has no icon for, drawn on a 24x24 grid with white strokes or fills
const CUSTOM_ICONS = {
    waves: '<g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M2 7c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/><path d="M2 12c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/><path d="M2 17c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/></g>',
    tree: '<g fill="#fff"><path d="M12 1.5 18.5 10H15l4.5 6h-15L9 10H5.5z"/><rect x="10.8" y="16" width="2.4" height="6" rx=".6"/></g>',
    mountain: '<g fill="#fff"><path d="M1.5 21 9 6.5l4.2 7.6L16 10l6.5 11z"/><path d="M9 6.5 7.3 9.8l1.7-.9 1.5 1 .9-1.5z" fill-opacity=".55"/></g>',
    grain: '<g fill="#fff"><path d="M12 22V6" stroke="#fff" stroke-width="1.4" fill="none"/><ellipse cx="12" cy="4.2" rx="1.3" ry="2.3"/><ellipse cx="9.6" cy="8" rx="1.2" ry="2.2" transform="rotate(-30 9.6 8)"/><ellipse cx="14.4" cy="8" rx="1.2" ry="2.2" transform="rotate(30 14.4 8)"/><ellipse cx="9.6" cy="12" rx="1.2" ry="2.2" transform="rotate(-30 9.6 12)"/><ellipse cx="14.4" cy="12" rx="1.2" ry="2.2" transform="rotate(30 14.4 12)"/><ellipse cx="9.6" cy="16" rx="1.2" ry="2.2" transform="rotate(-30 9.6 16)"/><ellipse cx="14.4" cy="16" rx="1.2" ry="2.2" transform="rotate(30 14.4 16)"/></g>',
    // Shaheed Minar: four pillars, a bent centre frame and the red sun behind
    minar: '<circle cx="12" cy="10" r="5" fill="#ef4444"/><g fill="#fff"><rect x="3" y="12" width="1.6" height="8.5"/><rect x="6.2" y="9.5" width="1.6" height="11"/><rect x="16.2" y="9.5" width="1.6" height="11"/><rect x="19.4" y="12" width="1.6" height="8.5"/><path d="M9.2 20.5V7.2L12 5.2l2.8 2v13.3h-1.6V8.1L12 7.2l-1.2.9v12.4z"/><rect x="1.5" y="20.5" width="21" height="1.6" rx=".4"/></g>',
    boat: '<g fill="#fff"><path d="M2.5 15.5h19l-3.2 5.2H5.7z"/><path d="M11.3 2.5v12H4.8z"/><path d="M12.7 5.5v9h5.6z" fill-opacity=".7"/></g>',
};

const escapeXml = (text) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

// Stable small number from a string, used to vary pattern positions per quiz
const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);

const renderAntNode = (node) => {
    const attrs = Object.entries(node.attrs ?? {})
        .filter(([key]) => key !== 'focusable')
        .map(([key, value]) => `${key}="${value}"`)
        .join(' ');
    const children = (node.children ?? []).map(renderAntNode).join('');
    return `<${node.tag} ${attrs}>${children}</${node.tag}>`;
};

const iconSvg = (name, x, y, size) => {
    if (name.startsWith('custom:')) {
        const body = CUSTOM_ICONS[name.slice('custom:'.length)];
        if (!body) throw new Error(`Unknown custom icon "${name}"`);
        return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24">${body}</svg>`;
    }
    const definition = require(`@ant-design/icons-svg/lib/asn/${name}Outlined`).default;
    const { viewBox } = definition.icon.attrs;
    const paths = definition.icon.children.map(renderAntNode).join('');
    return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${viewBox}" fill="#fff">${paths}</svg>`;
};

const patternSvg = (variant, seed) => {
    const a = seed % 97;
    const b = (seed >> 7) % 89;
    switch (variant) {
        case 0: // dot grid
            return `<defs><pattern id="p" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.2" fill="#fff" fill-opacity=".16"/></pattern></defs><rect width="${WIDTH}" height="${HEIGHT}" fill="url(#p)"/>`;
        case 1: // rings in a corner
            return [0, 1, 2, 3, 4].map((i) => `<circle cx="${1050 - a}" cy="${60 + b}" r="${90 + i * 70}" fill="none" stroke="#fff" stroke-opacity="${0.16 - i * 0.025}" stroke-width="3"/>`).join('');
        case 2: // diagonal stripes
            return `<defs><pattern id="p" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(${30 + (a % 30)})"><rect width="14" height="44" fill="#fff" fill-opacity=".07"/></pattern></defs><rect width="${WIDTH}" height="${HEIGHT}" fill="url(#p)"/>`;
        default: // soft bubbles
            return `<circle cx="${980 - b * 2}" cy="${120 + a}" r="150" fill="#fff" fill-opacity=".10"/><circle cx="${700 + a * 2}" cy="${560 - b}" r="110" fill="#fff" fill-opacity=".08"/><circle cx="${1130}" cy="${520}" r="70" fill="#fff" fill-opacity=".12"/>`;
    }
};

// Rough rendered width of a label in em, so long labels get a smaller font and never
// run into the icon. Bangla letters are wide; the hasanta and chandrabindu take no room.
const labelWidthEm = (text) => [...text].reduce((sum, c) => {
    if (c === '\u09CD' || c === '\u0981') return sum;
    if (/[\u0980-\u09FF]/.test(c)) return sum + 0.8;
    if (c === ' ') return sum + 0.3;
    if (/[A-Z0-9]/.test(c)) return sum + 0.66;
    return sum + 0.52;
}, 0);
const LABEL_WIDTH = 540; // from the icon circle's right edge to the right margin

const coverSvg = ({ slug, icon, label, palette, variant, caption }) => {
    const seed = hash(slug);
    const [from, to] = palette;
    const fontSize = Math.round(Math.min(140, LABEL_WIDTH / labelWidthEm(label)));
    const angle = (seed % 4) * 15;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<defs><linearGradient id="bg" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
${patternSvg(variant, seed)}
<circle cx="330" cy="330" r="185" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>
${iconSvg(icon, 215, 215, 230)}
<text x="1110" y="${330 + fontSize * 0.3}" text-anchor="end" font-family="${FONT}" font-size="${fontSize}" font-weight="700" fill="#fff">${escapeXml(label)}</text>
<text x="1110" y="${330 + fontSize * 0.65 + 44}" text-anchor="end" font-family="${FONT}" font-size="34" fill="#fff" fill-opacity=".8">${escapeXml(caption)}</text>
</svg>
`;
};

mkdirSync(OUT_DIR, { recursive: true });
const indexInCategory = {};
const seen = new Set();
for (const [slug, category, icon, label] of spec.covers) {
    if (seen.has(slug)) throw new Error(`Duplicate cover "${slug}"`);
    seen.add(slug);
    const theme = spec.categories[category];
    if (!theme) throw new Error(`Unknown category "${category}" for "${slug}"`);
    const i = indexInCategory[category] = (indexInCategory[category] ?? -1) + 1;
    const svg = coverSvg({
        slug,
        icon,
        label,
        caption: theme.caption,
        palette: theme.palettes[i % theme.palettes.length],
        variant: i % 4,
    });
    writeFileSync(join(OUT_DIR, `${slug}.svg`), svg);
}
console.log(`Generated ${seen.size} quiz covers in public/quiz-covers`);
