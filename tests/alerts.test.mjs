// Unit tests for the gi-free half of the panel's alert mark: the registry every
// producer publishes into, and the verdict the mark is drawn from.
// Run with `npm test` (which builds first and runs `node --test`).
import test from 'node:test';
import assert from 'node:assert/strict';

import {AlertRegistry, summarizeAlerts} from '../extension/alerts.js';

const WARNING = {
    id: 'claude-status-line',
    severity: 'warning',
    title: 'Claude status line belongs to somebody else',
    detail: ['Found: my-line.sh', 'The panel changed nothing.'],
};

const ERROR = {
    id: 'widget-load',
    severity: 'error',
    title: 'The clock widget failed to load',
};

test('no alerts means no button on the panel', () => {
    const summary = summarizeAlerts([]);
    assert.equal(summary.kind, 'none');
    assert.equal(summary.visible, false);
    assert.equal(summary.tooltip, '');
});

test('one warning shows the triangle and its facts, one per line', () => {
    const summary = summarizeAlerts([WARNING]);
    assert.equal(summary.kind, 'warning');
    assert.equal(summary.visible, true);
    assert.equal(summary.icon, 'dialog-warning-symbolic');
    assert.equal(
        summary.tooltip,
        [
            'Claude status line belongs to somebody else',
            'Found: my-line.sh',
            'The panel changed nothing.',
        ].join('\n')
    );
});

test('an error outranks a warning in both the icon and the order', () => {
    const summary = summarizeAlerts([WARNING, ERROR]);
    assert.equal(summary.kind, 'error');
    assert.equal(summary.icon, 'dialog-error-symbolic');
    assert.match(summary.tooltip, /^The clock widget failed to load\n\nClaude/);
});

test('alerts of one severity keep the order they were reported in', () => {
    const second = {...WARNING, id: 'second', title: 'Second', detail: undefined};
    const summary = summarizeAlerts([WARNING, second]);
    assert.match(summary.tooltip, /^Claude status line belongs to somebody else/);
    assert.match(summary.tooltip, /\n\nSecond$/);
});

test('a producer replaces its own alert instead of adding a second one', () => {
    const alerts = new AlertRegistry();
    alerts.apply(WARNING);
    alerts.apply({...WARNING, title: 'Now it is orphaned'});
    assert.equal(alerts.list().length, 1);
    assert.equal(alerts.summary().tooltip.split('\n')[0], 'Now it is orphaned');
});

test('clearing a cause leaves the others standing', () => {
    const alerts = new AlertRegistry();
    alerts.apply(WARNING);
    alerts.apply(ERROR);
    alerts.clear(WARNING.id);
    assert.deepEqual(
        alerts.list().map((alert) => alert.id),
        [ERROR.id]
    );
});

test('watchers hear every change and nothing else', () => {
    const alerts = new AlertRegistry();
    const seen = [];
    const unwatch = alerts.watch((list) => seen.push(list.length));

    alerts.apply(WARNING);
    // Re-publishing the same verdict must not wake anyone: producers re-check
    // on a timer, and a redraw per tick would re-measure the panel for nothing.
    alerts.apply({...WARNING});
    alerts.apply(ERROR);
    // Clearing a cause that never reported is equally silent.
    alerts.clear('never-reported');
    alerts.clear(WARNING.id);

    unwatch();
    alerts.apply(WARNING);

    assert.deepEqual(seen, [1, 2, 1]);
});
