// Unit tests for what the user is told about each Claude status-line slot
// state. The states themselves are tested in statusLineSlot.test.mjs; this is
// about the wording reaching the panel.
// Run with `npm test` (which builds first and runs `node --test`).
import test from 'node:test';
import assert from 'node:assert/strict';

import {
    CLAUDE_SLOT_ALERT_ID,
    claudeSlotAlert,
} from '../extension/plugins/ai-agent-usage/slotAlert.js';

const PATHS = {
    settingsPath: '/home/u/.claude/settings.json',
    hookPath: '/home/u/.claude/gnome-widget-panel-claude-hook.js',
    segmentsDir: '/home/u/.claude/status_line.d',
};

for (const state of ['free', 'ours', 'dispatched']) {
    test(`${state} is the panel doing its job, so there is nothing to say`, () => {
        assert.equal(claudeSlotAlert({state, command: null}, PATHS), null);
    });
}

test('taken names the foreign command and what the panel would run instead', () => {
    const alert = claudeSlotAlert(
        {state: 'taken', command: 'my-status-line.sh --fancy'},
        PATHS
    );
    assert.equal(alert.id, CLAUDE_SLOT_ALERT_ID);
    assert.equal(alert.severity, 'warning');
    const text = [alert.title, ...alert.detail].join('\n');
    assert.match(text, /my-status-line\.sh --fancy/);
    assert.match(text, /gnome-widget-panel-claude-hook\.js/);
    assert.match(text, /never replaces a status line it did not write/);
});

test('taken without a command still says what was found', () => {
    const alert = claudeSlotAlert({state: 'taken', command: null}, PATHS);
    assert.match(alert.detail[0], /statusLine setting without a command/);
});

test('orphan names the directory nobody reads', () => {
    const alert = claudeSlotAlert(
        {state: 'orphan', command: 'old-dispatcher'},
        PATHS
    );
    const text = [alert.title, ...alert.detail].join('\n');
    assert.match(text, /status_line\.d/);
    assert.match(text, /old-dispatcher/);
});

test('orphan with an empty slot says the slot is empty', () => {
    const alert = claudeSlotAlert({state: 'orphan', command: null}, PATHS);
    assert.match(alert.detail.join('\n'), /no statusLine setting at all/);
});

test('unreadable names the file it refuses to overwrite', () => {
    const alert = claudeSlotAlert({state: 'unreadable', command: null}, PATHS);
    assert.match(alert.title, /settings\.json is not a JSON object/);
    assert.match(alert.detail.join('\n'), /cannot read/);
});

test('every alert explains why Claude usage is missing', () => {
    for (const state of ['taken', 'orphan', 'unreadable']) {
        const alert = claudeSlotAlert({state, command: 'x'}, PATHS);
        assert.match(alert.detail.join('\n'), /no Claude usage/);
    }
});
