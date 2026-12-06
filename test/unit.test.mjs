import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const packageRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFile(path.join(packageRoot, relativePath), 'utf8');

test('manifest declares a DSH bundle with its patch and public entries', async () => {
  const manifest = JSON.parse(await read('package.json'));

  assert.equal(manifest.name, 'dsh-manim');
  assert.equal(manifest.license, 'MIT');
  assert.ok(manifest.dsh?.bundle?.patch, 'dsh.bundle.patch is declared');
  assert.ok(manifest.exports?.['.'], 'exports "." is declared');
  assert.ok(manifest.exports?.['./icon'], 'exports "./icon" is declared');
  assert.ok(manifest.exports?.['./locale/*.json'], 'locale exports are declared');

  await read(manifest.dsh.bundle.patch);
  for (const entry of Object.values(manifest.exports)) {
    if (!entry.includes('*')) {
      await read(entry.replace(/^\.\//, ''));
    }
  }
});

test('patch row enables the plugin under its package name', async () => {
  const patch = await read('cordis.patch.yml');

  assert.match(patch, /^\s*-\s*insert:/m);
  assert.match(patch, /name: dsh-manim/);
  assert.match(patch, /manimgxPath:/);
});

test('languages expose a title and a description', async () => {
  for (const language of ['en', 'zh']) {
    const locale = JSON.parse(await read(`locale/${language}.json`));

    assert.equal(typeof locale.meta?.title, 'string');
    assert.ok(locale.meta.title.length > 0, `${language}: title is not empty`);
    assert.equal(typeof locale.meta?.description, 'string');
    assert.ok(locale.meta.description.length > 0, `${language}: description is not empty`);
  }
});

test('every packaged skill has a kebab-case name and a description', async () => {
  const skillsDirectory = path.join(packageRoot, 'skills');
  const { readdir } = await import('node:fs/promises');
  const entries = await readdir(skillsDirectory, { withFileTypes: true });

  for (const entry of entries.filter((candidate) => candidate.isDirectory())) {
    const source = await readFile(path.join(skillsDirectory, entry.name, 'SKILL.md'), 'utf8');
    const frontmatter = /^---\n([\s\S]*?)\n---/.exec(source);

    assert.ok(frontmatter, `${entry.name}: SKILL.md has frontmatter`);
    assert.match(frontmatter[1], new RegExp(`^name: ${entry.name}$`, 'm'));
    assert.match(entry.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.match(frontmatter[1], /^description:\s*\S/m, `${entry.name}: description is present`);
  }
});

test('the plugin module loads and exports apply', async () => {
  const module = await import(path.join(packageRoot, 'index.js'));

  assert.equal(typeof module.apply, 'function');
  assert.equal(module.name, 'dsh-manim');
});
