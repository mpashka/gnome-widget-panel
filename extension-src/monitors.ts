// @tag:presets
//
// How a monitor and a set of monitors are named, free of any `gi://` import.
// The built-in screen is just `built-in`; an external one is its vendor and
// model. Neither the connector (one port meets different monitors) nor the
// serial number (every desk of an office would be a set of its own) takes part.

export interface MonitorInfo {
    vendor: string | null;
    product: string | null;
    connector: string;
    builtin: boolean;
}

export const BUILTIN_MONITOR = 'built-in';


export function monitorModel(monitor: MonitorInfo): string {
    if (monitor.builtin)
        return BUILTIN_MONITOR;
    const model = [monitor.vendor, monitor.product].filter(Boolean).join(' ');
    return model || monitor.connector;
}


/** Order-independent; two monitors of one model count twice. */
export function monitorSetName(models: string[]): string {
    const external = models.filter(model => model !== BUILTIN_MONITOR).sort();
    return models.includes(BUILTIN_MONITOR)
        ? [BUILTIN_MONITOR, ...external].join(' + ')
        : external.join(' + ');
}
