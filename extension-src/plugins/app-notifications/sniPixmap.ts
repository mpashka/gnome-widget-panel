// @tag:widget-app-notifications
//
// The gi-free half of the StatusNotifierItem host, unit-tested in
// tests/sniPixmap.test.mjs.

export const DEFAULT_ITEM_PATH = '/StatusNotifierItem';

export interface SniItemAddress {
    busName: string;
    objectPath: string;
}

/** Width and height of one entry of an `a(iiay)` icon pixmap list. */
export interface PixmapSize {
    width: number;
    height: number;
}

export interface SniIconFields {
    status: string;
    iconName: string;
    hasIconPixmap: boolean;
    attentionIconName: string;
    hasAttentionPixmap: boolean;
}

/** A name (themed, or an absolute path) or one of the pixmap properties; neither when the item sends no icon. */
export interface SniIconChoice {
    name: string;
    pixmap: 'IconPixmap' | 'AttentionIconPixmap' | null;
}

/**
 * Read one `RegisteredStatusNotifierItems` entry: ubuntu-appindicators writes
 * `<busName>@<objectPath>` for an item registered by path and the bare service
 * name for one registered by name; the spec's own form is
 * `<busName>/<objectPath>`. Null for an entry in none of these forms.
 */
export function parseItemEntry(entry: string): SniItemAddress | null {
    if (typeof entry !== 'string' || entry === '')
        return null;
    // A bus name holds neither '@' nor '/', so the first of them ends it.
    const at = entry.indexOf('@');
    if (at > 0 && entry[at + 1] === '/')
        return {busName: entry.slice(0, at), objectPath: entry.slice(at + 1)};
    const slash = entry.indexOf('/');
    if (slash === 0 || at >= 0)
        return null;
    if (slash > 0)
        return {busName: entry.slice(0, slash), objectPath: entry.slice(slash)};
    return {busName: entry, objectPath: DEFAULT_ITEM_PATH};
}

/**
 * The `Main.panel.statusArea` role of the top-bar indicator ubuntu-appindicators
 * builds for a watcher entry: its `util.js indicatorId` is the entry itself.
 */
export function statusAreaRole(entry: string): string {
    return `appindicator-${entry}`;
}

export function isShownStatus(status: string): boolean {
    return status !== 'Passive';
}

/** A name is preferred over a pixmap (the spec's order); `NeedsAttention` prefers the attention icon. */
export function chooseIcon(fields: SniIconFields): SniIconChoice {
    if (fields.status === 'NeedsAttention') {
        if (fields.attentionIconName)
            return {name: fields.attentionIconName, pixmap: null};
        if (fields.hasAttentionPixmap)
            return {name: '', pixmap: 'AttentionIconPixmap'};
    }
    if (fields.iconName)
        return {name: fields.iconName, pixmap: null};
    if (fields.hasIconPixmap)
        return {name: '', pixmap: 'IconPixmap'};
    return {name: '', pixmap: null};
}

/**
 * Index of the pixmap to draw at `preferred` pixels: the smallest at least that
 * big both ways, else the largest. Entries with no area are skipped; -1 when
 * none is left.
 */
export function pickPixmap(sizes: PixmapSize[], preferred: number): number {
    let best = -1;
    let bestArea = 0;
    let largest = -1;
    let largestArea = 0;
    sizes.forEach(({width, height}, index) => {
        if (!(width > 0 && height > 0))
            return;
        const area = width * height;
        if (area > largestArea) {
            largest = index;
            largestArea = area;
        }
        if (width >= preferred && height >= preferred &&
            (best < 0 || area < bestArea)) {
            best = index;
            bestArea = area;
        }
    });
    return best >= 0 ? best : largest;
}

/** Whether `byteLength` bytes hold a whole ARGB32 pixmap of this size. */
export function pixmapComplete(width: number, height: number, byteLength: number): boolean {
    return width > 0 && height > 0 && byteLength >= width * height * 4;
}

export function themedIconFileNames(name: string): string[] {
    return [`${name}.svg`, `${name}.png`];
}

/**
 * Of the files found under an item's `IconThemePath`, the one to draw at
 * `preferred` pixels: an SVG first, then the smallest `<N>x<N>` raster at least
 * `preferred`, then the largest smaller one, then a raster whose path names no
 * size. Null when no file is named after the icon.
 */
export function pickThemedIconFile(paths: string[], name: string, preferred: number): string | null {
    const names = themedIconFileNames(name);
    let best: string | null = null;
    let bestRank = Infinity;
    for (const path of paths) {
        const base = path.slice(path.lastIndexOf('/') + 1);
        if (!names.includes(base))
            continue;
        const rank = themedFileRank(path, base, preferred);
        if (rank < bestRank) {
            best = path;
            bestRank = rank;
        }
    }
    return best;
}


function themedFileRank(path: string, base: string, preferred: number): number {
    if (base.endsWith('.svg'))
        return 0;
    const match = /\/(\d+)x\d+(?:@\d+)?\//.exec(path);
    if (!match)
        return 3e6;
    const size = Number(match[1]);
    return size >= preferred ? 1 + size : 2e6 - size;
}

/**
 * The `ToolTip` title and body when the item sends them, else its `Title`. The
 * body may carry the spec's HTML subset; the tooltip is a plain label, so tags
 * are dropped.
 */
export function tooltipText(title: string, toolTipTitle: string, toolTipBody: string): string {
    const body = (toolTipBody ?? '').replace(/<[^>]*>/g, '').trim();
    const head = (toolTipTitle ?? '').trim() || (title ?? '').trim();
    if (head && body && body !== head)
        return `${head}\n${body}`;
    return head || body;
}
