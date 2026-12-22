// @ts-nocheck
// @tag:mechanism

/**
 * Run `clear` when `actor` is destroyed, so the owner stops holding a disposed
 * wrapper. Needed for an actor parented somewhere else — `Main.uiGroup`, the
 * layout manager's chrome, `modalDialogGroup` — which can be disposed before its
 * owner's own teardown runs: calling anything on it then is a "has been already
 * disposed" line in the journal (gwp-344).
 */
export function clearOnDestroy(actor, clear) {
    if (!actor)
        return;
    actor.connect('destroy', () => clear());
}
