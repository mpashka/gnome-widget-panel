// @tag:widget-ai-agent-usage @tag:alerts
//
// What the user is told when the panel left Claude's status line alone. The
// decision itself is statusLineSlot.ts; this turns it into words, and is
// gi-free for the same reason that one is — the wording is unit-tested in Node
// (../../../tests/slotAlert.test.mjs) rather than read off a screen.

import type {PanelAlert} from '../../alerts.js';
import type {SlotReport} from './statusLineSlot.js';

/** The one cause this module reports, so the collector can clear it by key. */
export const CLAUDE_SLOT_ALERT_ID = 'claude-status-line';

export interface SlotAlertPaths {
    /** `~/.claude/settings.json`. */
    settingsPath: string;
    /** The hook the panel would run if the slot were its own. */
    hookPath: string;
    /** `~/.claude/status_line.d/`. */
    segmentsDir: string;
}

const NO_CLAUDE_DATA =
    'Until then the panel gets no Claude usage: that arrives through the status line.';


/**
 * The alert for a slot state, or `null` when the state is one the panel handles
 * by itself — including Claude not being installed at all, which is a normal
 * machine and not a fault.
 */
export function claudeSlotAlert(
    report: SlotReport,
    paths: SlotAlertPaths
): PanelAlert | null {
    const base = {id: CLAUDE_SLOT_ALERT_ID, severity: 'warning'} as const;

    switch (report.state) {
        case 'taken':
            return {
                ...base,
                title: "Claude's status line belongs to another command",
                detail: [
                    `Found: ${report.command ?? '(a statusLine setting without a command)'}`,
                    `The panel would run instead: ${paths.hookPath}`,
                    'It never replaces a status line it did not write, so it changed nothing.',
                    NO_CLAUDE_DATA,
                ],
            };

        case 'orphan':
            return {
                ...base,
                title: "Nothing runs the panel's Claude status-line segment",
                detail: [
                    `${paths.segmentsDir} exists, but the status line does not read it.`,
                    report.command === null
                        ? 'There is no statusLine setting at all.'
                        : `Status line: ${report.command}`,
                    'A segment nobody runs is not an install, so the panel wrote nothing.',
                    NO_CLAUDE_DATA,
                ],
            };

        case 'unreadable':
            return {
                ...base,
                title: `${paths.settingsPath} is not a JSON object`,
                detail: [
                    'The panel will not overwrite a settings file it cannot read.',
                    'Repair or remove the file, then restart GNOME Shell.',
                    NO_CLAUDE_DATA,
                ],
            };

        default:
            return null;
    }
}
