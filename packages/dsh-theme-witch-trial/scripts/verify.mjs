#!/usr/bin/env node
/**
 * Static checks for the theme package: required files, manifest shape, patch
 * row, locale detail paths, the token table and every generated asset
 * (content-hashed file name, on-disk bytes, no strays). It does not load the
 * client module (that needs the browser loader).
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const failures = []
const notes = []

const requireFile = (relative) => {
  const path = join(root, relative)
  if (!existsSync(path)) failures.push(`missing file: ${relative}`)
  return path
}

const readJson = (relative) => {
  const path = requireFile(relative)
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    failures.push(`${relative} is not valid JSON: ${error.message}`)
    return undefined
  }
}

for (const file of [
  'package.json', 'index.js', 'client.js', 'cordis.patch.yml',
  'locale/en.json', 'locale/zh.json', 'icon.svg',
  'docs/DETAIL.md', 'docs/DETAIL.zh.md', 'docs/preview.svg',
  'docs/ASSETS.md', 'lib/assets',
]) requireFile(file)

const pkg = readJson('package.json')
if (pkg !== undefined) {
  if (pkg.name !== 'dsh-theme-witch-trial') failures.push(`package.json name is ${pkg.name}`)
  if (pkg.private !== true) failures.push('package.json must stay private: it ships game-derived art')
  if (pkg.dsh?.bundle?.patch !== './cordis.patch.yml') failures.push('package.json dsh.bundle.patch is wrong')
  if (pkg.dsh?.client?.platform !== 'web') failures.push('package.json dsh.client.platform must be web')
  if (pkg.dsh?.client?.immediately !== true) failures.push('package.json dsh.client.immediately must be true')
  for (const injected of [
    '@deepseek-ai/dsh-client-ui-theme',
    '@deepseek-ai/dsh-client-ui-layout',
    '@deepseek-ai/dsh-client-ui-conversation',
  ]) {
    if (!(pkg.dsh?.client?.inject ?? []).includes(injected)) {
      failures.push(`package.json dsh.client.inject is missing ${injected}`)
    }
  }
  for (const exported of ['.', './client', './locale/*.json', './icon']) {
    if (!(exported in (pkg.exports ?? {}))) failures.push(`package.json exports is missing ${exported}`)
  }
  if (pkg.exports?.['./assets/*'] !== './lib/assets/*') {
    failures.push("package.json must publish assets through './assets/*': './lib/assets/*'")
  }
  for (const entry of ['client.js', 'cordis.patch.yml', 'locale/*.json', 'icon.svg', 'lib/assets']) {
    if (!(pkg.files ?? []).includes(entry)) failures.push(`package.json files is missing ${entry}`)
  }
  notes.push(`package ${pkg.name}@${pkg.version}`)
}

const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
if (!patch.includes('id: theme-witch-trial')) failures.push('cordis.patch.yml has no theme-witch-trial row')
if (!patch.includes('name: dsh-theme-witch-trial')) failures.push('cordis.patch.yml row does not resolve the package')

for (const [file, detail] of [['locale/en.json', 'docs/DETAIL.md'], ['locale/zh.json', 'docs/DETAIL.zh.md']]) {
  const locale = readJson(file)
  if (locale === undefined) continue
  if (typeof locale.meta?.title !== 'string' || locale.meta.title.length === 0) failures.push(`${file} has no meta.title`)
  if (typeof locale.meta?.description !== 'string' || locale.meta.description.length < 40) {
    failures.push(`${file} meta.description must explain the plugin`)
  }
  if (locale.meta?.detail !== detail) failures.push(`${file} meta.detail should be ${detail}`)
  if (!existsSync(join(root, detail))) failures.push(`declared detail document missing: ${detail}`)
}

const client = readFileSync(join(root, 'client.js'), 'utf8')
if (!client.includes("id: 'dsh-theme-witch-trial'")) failures.push('client.js loader id does not match the package name')
if (!client.includes('ctx.theme.overrideTokens')) failures.push('client.js never overrides theme tokens')
for (const slot of [
  'conversation.hero.frame',
  'shell.overlay',
  'shell.bottom',
  'conversation.composer.dock',
]) {
  if (!client.includes(`'${slot}'`)) failures.push(`client.js does not register ${slot}`)
}

const start = client.indexOf('const TOKENS = {')
const end = client.indexOf('\n    };', start)
if (start === -1 || end === -1) {
  failures.push('client.js TOKENS table not found')
} else {
  const block = client.slice(start, end)
  const lines = block.split('\n').filter(line => line.includes("'--dsw-"))
  const seen = new Set()
  for (const line of lines) {
    const name = line.match(/'(--dsw-[a-z0-9-]+)'/)?.[1]
    if (name === undefined) {
      failures.push(`unparsed token line: ${line.trim()}`)
      continue
    }
    if (seen.has(name)) failures.push(`duplicate token: ${name}`)
    seen.add(name)
    const pair = line.match(/p\('([^']*)', '([^']*)'\)/)
    if (pair === null) failures.push(`token ${name} must pass a light and a dark value to p()`)
    else if (pair[1].length === 0 || pair[2].length === 0) failures.push(`token ${name} has an empty palette value`)
  }
  notes.push(`${seen.size} alias tokens`)
}

const assetsStart = client.indexOf('// @assets-begin')
const assetsEnd = client.indexOf('// @assets-end', assetsStart)
if (assetsStart === -1 || assetsEnd === -1) {
  failures.push('client.js has no generated ASSETS block')
} else {
  const assetsDir = join(root, 'lib', 'assets')
  const referenced = new Set()
  const entries = [...client.slice(assetsStart, assetsEnd).matchAll(/(\w+):\s*'(plugins\/[^']+)'/g)]
  if (entries.length === 0) failures.push('the ASSETS block is empty; run scripts/build_assets.py')
  for (const [, key, reference] of entries) {
    const prefix = 'plugins/dsh-theme-witch-trial/assets/'
    if (!reference.startsWith(prefix)) {
      failures.push(`asset ${key} is not under ${prefix}`)
      continue
    }
    const name = reference.slice(prefix.length)
    referenced.add(name)
    const path = join(assetsDir, name)
    if (!existsSync(path)) {
      failures.push(`asset file missing: ${name}`)
      continue
    }
    const bytes = readFileSync(path)
    const revision = createHash('sha1').update(bytes).digest('hex').slice(0, 12)
    if (!name.startsWith(`${key}-${revision}.`)) {
      failures.push(`asset ${name} does not carry the sha1-12 of its bytes (expected ${key}-${revision}.*)`)
    }
  }
  const onDisk = readdirSync(assetsDir).filter(name => name.endsWith('.webp'))
  for (const name of onDisk) {
    if (!referenced.has(name)) failures.push(`stray asset not referenced by client.js: ${name}`)
  }
  notes.push(`${entries.length} assets, ${onDisk.length} files on disk`)
}

if (failures.length > 0) {
  console.error('verify failed:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}
for (const note of notes) console.log(note)
console.log('verify ok')
