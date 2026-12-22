// Unit tests for the gi-free StatusNotifierItem helpers of app-notifications.
// Run with `npm test` (which builds first).
import test from 'node:test';
import assert from 'node:assert/strict';

import {
    chooseIcon,
    isShownStatus,
    parseItemEntry,
    pickPixmap,
    pickThemedIconFile,
    pixmapComplete,
    statusAreaRole,
    tooltipText,
} from '../extension/plugins/app-notifications/sniPixmap.js';

test('an entry registered by path is the unique name and the path joined by @', () => {
    assert.deepEqual(parseItemEntry(':1.45@/org/ayatana/NotificationItem/telegram'), {
        busName: ':1.45',
        objectPath: '/org/ayatana/NotificationItem/telegram',
    });
});

test('an entry registered by service name lives at the default path', () => {
    assert.deepEqual(parseItemEntry('org.kde.StatusNotifierItem-1234-1'), {
        busName: 'org.kde.StatusNotifierItem-1234-1',
        objectPath: '/StatusNotifierItem',
    });
});

test('the spec form joins the bus name and the path by /', () => {
    assert.deepEqual(parseItemEntry(':1.7/StatusNotifierItem'), {
        busName: ':1.7',
        objectPath: '/StatusNotifierItem',
    });
});

test('an entry in no known form is refused', () => {
    for (const entry of ['', '/StatusNotifierItem', '@/x', 'name@nopath', null])
        assert.equal(parseItemEntry(entry), null, String(entry));
});

test('the status-area role is the ubuntu-appindicators indicator id', () => {
    assert.equal(statusAreaRole(':1.45@/StatusNotifierItem'), 'appindicator-:1.45@/StatusNotifierItem');
});

test('only a Passive item is hidden', () => {
    assert.equal(isShownStatus('Passive'), false);
    assert.equal(isShownStatus('Active'), true);
    assert.equal(isShownStatus('NeedsAttention'), true);
});

const fields = overrides => ({
    status: 'Active',
    iconName: '',
    hasIconPixmap: false,
    attentionIconName: '',
    hasAttentionPixmap: false,
    ...overrides,
});

test('an icon name wins over a pixmap', () => {
    assert.deepEqual(chooseIcon(fields({iconName: 'telegram', hasIconPixmap: true})),
        {name: 'telegram', pixmap: null});
});

test('a pixmap is used when the name is empty', () => {
    assert.deepEqual(chooseIcon(fields({hasIconPixmap: true})), {name: '', pixmap: 'IconPixmap'});
});

test('NeedsAttention shows the attention icon, name before pixmap', () => {
    assert.deepEqual(chooseIcon(fields({
        status: 'NeedsAttention', iconName: 'mail', attentionIconName: 'mail-unread', hasAttentionPixmap: true,
    })), {name: 'mail-unread', pixmap: null});
    assert.deepEqual(chooseIcon(fields({status: 'NeedsAttention', iconName: 'mail', hasAttentionPixmap: true})),
        {name: '', pixmap: 'AttentionIconPixmap'});
});

test('NeedsAttention without an attention icon keeps the normal one', () => {
    assert.deepEqual(chooseIcon(fields({status: 'NeedsAttention', iconName: 'mail'})),
        {name: 'mail', pixmap: null});
});

test('the attention icon is ignored while the item is not asking for attention', () => {
    assert.deepEqual(chooseIcon(fields({iconName: 'mail', attentionIconName: 'mail-unread'})),
        {name: 'mail', pixmap: null});
});

test('an item with no icon at all chooses nothing', () => {
    assert.deepEqual(chooseIcon(fields({})), {name: '', pixmap: null});
});

test('the smallest pixmap at least the requested size is picked', () => {
    const sizes = [{width: 64, height: 64}, {width: 16, height: 16}, {width: 32, height: 32}];
    assert.equal(pickPixmap(sizes, 24), 2);
    assert.equal(pickPixmap(sizes, 32), 2);
    assert.equal(pickPixmap(sizes, 48), 0);
});

test('when every pixmap is smaller, the largest is picked', () => {
    assert.equal(pickPixmap([{width: 16, height: 16}, {width: 22, height: 22}], 48), 1);
});

test('a pixmap must reach the size both ways', () => {
    assert.equal(pickPixmap([{width: 64, height: 16}, {width: 32, height: 32}], 24), 1);
});

test('pixmaps with no area are skipped, and none left gives -1', () => {
    assert.equal(pickPixmap([{width: 0, height: 0}, {width: 16, height: 16}], 24), 1);
    assert.equal(pickPixmap([{width: 0, height: 22}], 24), -1);
    assert.equal(pickPixmap([], 24), -1);
});

test('a pixmap is complete with four bytes per pixel', () => {
    assert.equal(pixmapComplete(2, 3, 24), true);
    assert.equal(pixmapComplete(2, 3, 23), false);
    assert.equal(pixmapComplete(0, 3, 24), false);
});

test('in a theme directory an SVG wins over any raster', () => {
    assert.equal(pickThemedIconFile([
        '/t/hicolor/48x48/apps/app.png',
        '/t/hicolor/scalable/apps/app.svg',
    ], 'app', 24), '/t/hicolor/scalable/apps/app.svg');
});

test('among rasters the smallest one at least the requested size wins', () => {
    assert.equal(pickThemedIconFile([
        '/t/hicolor/16x16/apps/app.png',
        '/t/hicolor/64x64/apps/app.png',
        '/t/hicolor/32x32/apps/app.png',
    ], 'app', 24), '/t/hicolor/32x32/apps/app.png');
});

test('with only smaller rasters the largest wins, and a sizeless path comes last', () => {
    assert.equal(pickThemedIconFile([
        '/t/other/app.png',
        '/t/hicolor/16x16/apps/app.png',
        '/t/hicolor/22x22/apps/app.png',
    ], 'app', 24), '/t/hicolor/22x22/apps/app.png');
    assert.equal(pickThemedIconFile(['/t/other/app.png'], 'app', 24), '/t/other/app.png');
});

test('files named after another icon do not count', () => {
    assert.equal(pickThemedIconFile(['/t/hicolor/22x22/apps/app-extra.png', '/t/app.xpm'], 'app', 24), null);
});

test('the tooltip is the ToolTip title and body, else the item title', () => {
    assert.equal(tooltipText('Telegram', 'Telegram', '3 unread'), 'Telegram\n3 unread');
    assert.equal(tooltipText('Telegram', '', ''), 'Telegram');
    assert.equal(tooltipText('', '', ''), '');
});

test('the tooltip body loses its markup and is not repeated', () => {
    assert.equal(tooltipText('App', 'Mail', '<b>2</b> new'), 'Mail\n2 new');
    assert.equal(tooltipText('App', 'Mail', 'Mail'), 'Mail');
});
