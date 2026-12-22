// @tag:alerts
//
// Until this existed, every failure the extension could not hide went to the
// journal only — a widget whose `create()` threw was skipped and logged, a
// Claude status line owned by somebody else was left alone and logged — so what
// reached the user was a thing that was simply not there, with no way to learn
// why. See docs/implementation/alerts.md.
//
// Free of any `gi://` import on purpose: the registry and the verdict are plain
// logic, unit-tested in Node (../tests/alerts.test.mjs). The actor that draws
// the verdict is alertButton.ts.

/**
 * `error` — the panel cannot do the job at all; `warning` — it did what it
 * safely could and something is missing because of it.
 */
export type AlertSeverity = 'warning' | 'error';

export interface PanelAlert {
    /**
     * Key of the *cause*, not of the occurrence: re-applying the same id
     * replaces the previous text instead of adding a second line, which is what
     * lets a producer simply re-publish its verdict on every check.
     */
    id: string;
    severity: AlertSeverity;
    /** One line, in the user's terms. */
    title: string;
    /** Further lines, one fact each, shown under the title. */
    detail?: string[];
}

export interface AlertSummary {
    kind: 'none' | AlertSeverity;
    /**
     * An alert indicator is a warning plus the way to read it, so with nothing
     * to warn about it takes no panel space (UX: a warning is shown only while
     * it stands).
     */
    visible: boolean;
    icon: string;
    /** Hover text: one fact per line, a blank line between alerts. */
    tooltip: string;
}

// Adwaita's own names, so the mark follows the user's icon theme instead of
// shipping a picture of a warning.
const ICON_WARNING = 'dialog-warning-symbolic';
const ICON_ERROR = 'dialog-error-symbolic';
// Never on screen while `none` hides the button; kept so that a summary is a
// complete description of a button rather than a hole.
const ICON_NONE = 'object-select-symbolic';

const SEVERITY_RANK: Record<AlertSeverity, number> = {error: 2, warning: 1};


function alertLines(alert: PanelAlert): string[] {
    return [alert.title, ...(alert.detail ?? [])];
}


/** Loudest first; within one severity, whoever reported first. */
export function summarizeAlerts(alerts: PanelAlert[]): AlertSummary {
    if (alerts.length === 0)
        return {kind: 'none', visible: false, icon: ICON_NONE, tooltip: ''};

    const ordered = [...alerts].sort(
        (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]
    );
    const kind = ordered[0].severity;
    return {
        kind,
        visible: true,
        icon: kind === 'error' ? ICON_ERROR : ICON_WARNING,
        tooltip: ordered.map((alert) => alertLines(alert).join('\n')).join('\n\n'),
    };
}


function sameText(a: PanelAlert, b: PanelAlert): boolean {
    return (
        a.severity === b.severity &&
        alertLines(a).join('\n') === alertLines(b).join('\n')
    );
}


/**
 * One per extension, created in `enable()` and handed both to everything that
 * can produce an alert and to the panel that draws them — so it outlives the
 * panel the way the AI collector does, and a settings edit that rebuilds the
 * widgets cannot lose a warning that still stands.
 */
export class AlertRegistry {
    private _alerts = new Map<string, PanelAlert>();
    private _watchers = new Set<(alerts: PanelAlert[]) => void>();

    list(): PanelAlert[] {
        return [...this._alerts.values()];
    }

    summary(): AlertSummary {
        return summarizeAlerts(this.list());
    }

    /**
     * Re-applying identical text is a no-op: producers re-check on a timer, and
     * a watcher woken every tick would redraw the button and re-measure the
     * panel for a picture that did not change.
     */
    apply(alert: PanelAlert): void {
        const previous = this._alerts.get(alert.id);
        if (previous && sameText(previous, alert))
            return;
        this._alerts.set(alert.id, alert);
        this._notify();
    }

    clear(id: string): void {
        if (this._alerts.delete(id))
            this._notify();
    }

    /**
     * Returns the function that stops watching: the panel is rebuilt far more
     * often than the registry, and a button that outlived its subscription
     * would keep a destroyed actor alive.
     */
    watch(listener: (alerts: PanelAlert[]) => void): () => void {
        this._watchers.add(listener);
        return () => {
            this._watchers.delete(listener);
        };
    }

    destroy(): void {
        this._watchers.clear();
    }

    private _notify(): void {
        const alerts = this.list();
        for (const listener of [...this._watchers])
            listener(alerts);
    }
}
