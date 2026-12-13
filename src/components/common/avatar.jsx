import { Avatar as AntAvatar } from 'antd';

// [background, text] per name, so the same name always gets the same colors
const PALETTE = [
    ['#EDE9FE', '#6D28D9'], // violet
    ['#E0F2FE', '#0369A1'], // sky
    ['#D1FAE5', '#047857'], // emerald
    ['#FEF3C7', '#B45309'], // amber
    ['#FFE4E6', '#BE123C'], // rose
    ['#E0E7FF', '#4338CA'], // indigo
];

// Pixel sizes and initials font size for each size name
const SIZES = {
    sm: [32, 12],
    md: [40, 14],
    lg: [64, 20],
    xl: [80, 24],
    '2xl': [112, 36],
};

const getInitials = (name = '') => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getColors = (name = '') => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    return PALETTE[hash % PALETTE.length];
};

/**
 * Profile picture (Ant Design Avatar) when `src` is set and loads,
 * otherwise the name's initials on a color picked from the name.
 */
export default function Avatar({ name, src, size = 'md', className = '' }) {
    const [pixels, fontSize] = SIZES[size] ?? SIZES.md;
    const [background, color] = getColors(name);

    return (
        <AntAvatar
            src={src || undefined}
            size={pixels}
            alt=""
            aria-hidden="true"
            title={name}
            className={`shrink-0 font-bold ${className}`}
            style={src ? { background: '#F5F3FF' } : { background, color, fontSize }}
        >
            {getInitials(name)}
        </AntAvatar>
    );
}
