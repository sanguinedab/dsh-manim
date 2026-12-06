/**
 * dsh-manim — ManimGX skills for DeepSeek Harness.
 *
 * The bundle stays thin: it teaches the agent how to install manimgx and how
 * to author ManimGX scenes, then lets the agent call the `manimgx` CLI
 * directly. Rendered MP4s are shown inline by the client-side
 * `manimgx-video` fence.
 *
 * @module dsh-manim
 */

import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Stable loader identity. */
export const name = 'dsh-manim'

/** The only host service this plugin needs is the skill registry. */
export const inject = ['skills']

const PLUGIN_ROOT = dirname(fileURLToPath(import.meta.url))
const SKILLS_DIR = join(PLUGIN_ROOT, 'skills')
const PROVIDER = 'dsh-manim'

/**
 * Register the packaged ManimGX skills.
 * @param ctx - plugin context exposing the skills service.
 */
export function apply(ctx) {
  registerSkills(ctx)
}

/* ------------------------------------------------------------------ */
/* Skills                                                             */
/* ------------------------------------------------------------------ */

/** Split a SKILL.md into its YAML frontmatter subset and markdown body. */
function parseSkillMarkdown(text) {
  const normalized = text.replace(/\r\n/g, '\n')
  const meta = {}
  if (!normalized.startsWith('---\n')) return { meta, body: normalized }
  const close = normalized.indexOf('\n---', 4)
  if (close === -1) return { meta, body: normalized }
  const frontmatter = normalized.slice(4, close)
  const body = normalized.slice(close + 4).replace(/^\n+/, '')
  const lines = frontmatter.split('\n')
  let key
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue
    if (!line.startsWith(' ') && !line.startsWith('\t')) {
      const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line)
      if (match === null) {
        key = undefined
        continue
      }
      const [, name, rest] = match
      if (rest === '|' || rest === '|-' || rest === '>' || rest === '>-') {
        key = name
        const block = []
        for (index += 1; index < lines.length; index += 1) {
          if (lines[index].trim() === '') {
            block.push('')
            continue
          }
          if (!/^\s/.test(lines[index])) {
            index -= 1
            break
          }
          block.push(lines[index].replace(/^\s{1,4}/, ''))
        }
        meta[name] = block.join('\n').trim()
      } else {
        key = undefined
        meta[name] = rest.trim()
      }
    } else if (key !== undefined) {
      meta[key] = `${meta[key] ?? ''}\n${line.trim()}`.trim()
    }
  }
  return { meta, body }
}

/** Read every skill bundle from the packaged `skills/` directory. */
function collectSkills() {
  const skills = []
  let entries
  try {
    entries = readdirSync(SKILLS_DIR, { withFileTypes: true })
  } catch {
    return skills
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const dir = join(SKILLS_DIR, entry.name)
    const file = join(dir, 'SKILL.md')
    let parsed
    try {
      parsed = parseSkillMarkdown(readFileSync(file, 'utf8'))
    } catch {
      continue
    }
    const name = typeof parsed.meta.name === 'string' && parsed.meta.name.trim() !== '' ? parsed.meta.name.trim() : entry.name
    const description = typeof parsed.meta.description === 'string' ? parsed.meta.description.trim() : ''
    if (description === '' || parsed.body.trim() === '') continue
    skills.push({
      name,
      description,
      ...typeof parsed.meta.whenToUse === 'string' && parsed.meta.whenToUse !== undefined ? { whenToUse: parsed.meta.whenToUse } : {},
      invocation: { modelInvocable: true, userInvocable: true },
      source: 'custom',
      provider: PROVIDER,
      resourceBase: { kind: 'directory', path: dir },
      path: file,
      content: parsed.body,
    })
  }
  return skills
}

function registerSkills(ctx) {
  const skills = collectSkills()
  if (skills.length === 0) {
    ctx.logger?.warn?.(`${PROVIDER}: no packaged skills found under ${SKILLS_DIR}`)
    return
  }
  for (const skill of skills) {
    ctx.skills.register(skill)
  }
}
