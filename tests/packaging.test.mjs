// What the shipped tree must look like for extensions.gnome.org. The rules and
// why each one exists: docs/process/ego-best-practices.md. A checklist in a
// document is forgotten between uploads; this fails the build instead.

import {strict as assert} from 'node:assert';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {dirname, extname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const built = join(root, 'extension');

const DOCUMENTED_METADATA_KEYS = new Set([
    'name',
    'uuid',
    'description',
    'version',
    'version-name',
    'shell-version',
    'url',
    'session-modes',
    'settings-schema',
    'gettext-domain',
    'donations',
]);

function filesUnder(dir) {
    const found = [];
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory())
            found.push(...filesUnder(full));
        else
            found.push(full);
    }
    return found;
}

const shipped = filesUnder(built).map(path => relative(built, path));


test('no documentation is shipped', () => {
    const markdown = shipped.filter(path => extname(path) === '.md');
    assert.deepEqual(markdown, [], 'README.md/index.md belong next to the source, not in the upload');
});


test('no tooling comments survive into the shipped code', () => {
    const offenders = [];
    for (const path of shipped) {
        if (!['.js', '.gjs'].includes(extname(path)))
            continue;
        const lines = readFileSync(join(built, path), 'utf8').split('\n');
        lines.forEach((line, index) => {
            if (/^[ \t]*\/\/[ \t]*@(ts-nocheck|tag:)/.test(line))
                offenders.push(`${path}:${index + 1}`);
        });
    }
    assert.deepEqual(offenders, [], 'strip them in ./gwp build, keep them in extension-src/');
});


test('the GPL notice ships with the code that points at it', () => {
    assert.ok(shipped.includes('LICENSE'), 'LICENSE must be in the built tree');
});


test('metadata.json carries only documented keys', () => {
    const metadata = JSON.parse(readFileSync(join(built, 'metadata.json'), 'utf8'));
    const undocumented = Object.keys(metadata).filter(key => !DOCUMENTED_METADATA_KEYS.has(key));
    assert.deepEqual(undocumented, [], 'EGO asks for the documented keys and no others');
});


test('the standalone GJS helpers are marked as such', () => {
    const helpers = shipped.filter(path => extname(path) === '.gjs');
    assert.ok(helpers.length > 0, 'the helpers must still ship — they are spawned at runtime');
    for (const helper of helpers) {
        const first = readFileSync(join(built, helper), 'utf8').split('\n')[0];
        assert.equal(first, '#!@GJS@ -m', `${helper} must open with the standalone-GJS marker`);
    }
});
