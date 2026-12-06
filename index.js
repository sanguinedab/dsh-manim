/**
 * dsh-manim — Manim animations for DeepSeek Harness.
 *
 * Registers two Manim skills (ManimGX authoring rules and narrative planning)
 * and a `render_manim` tool that renders ManimGX scene source through the
 * locally installed `manimgx` CLI. Each render writes the scene source, the
 * MP4, and manimgx's storyboard contact sheet into the workspace under
 * `.dsh-manim/`, then returns their paths so the agent can show the
 * storyboard inline and offer the video as a file.
 *
 * @module dsh-manim
 */

import { spawn } from 'node:child_process'
import { constants } from 'node:fs'
import { access, mkdir, stat, writeFile } from 'node:fs/promises'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Stable loader identity. */
export const name = 'dsh-manim'

/** Services used by the skills and render tool. */
export const inject = ['tools', 'skills', 'workingDirectory']

const PLUGIN_ROOT = dirname(fileURLToPath(import.meta.url))
const SKILLS_DIR = join(PLUGIN_ROOT, 'skills')
const PROVIDER = 'dsh-manim'

const QUALITY = {
  draft: { resolution: '960x540', fps: 30, preset: 'ultrafast', label: 'draft — fast preview' },
  standard: { resolution: '1280x720', fps: 30, preset: 'fast', label: 'standard' },
  high: { resolution: '1920x1080', fps: 60, preset: 'medium', label: 'high — final render' },
}

const DEFAULT_TIMEOUT_MS = 300_000

/** Normalize the loader row config; missing or invalid fields fall back. */
function normalizeConfig(raw) {
  const config = raw !== null && typeof raw === 'object' ? raw : {}
  return {
    manimgxPath: typeof config.manimgxPath === 'string' && config.manimgxPath.trim() !== '' ? config.manimgxPath.trim() : undefined,
    outputDir: typeof config.outputDir === 'string' && config.outputDir.trim() !== '' ? config.outputDir.trim() : '.dsh-manim',
    timeoutMs: Number.isSafeInteger(config.timeoutMs) && config.timeoutMs >= 5_000 ? config.timeoutMs : DEFAULT_TIMEOUT_MS,
  }
}

/**
 * Register the Manim skills and the render tool.
 * @param ctx - plugin context exposing the skills, tools, and workingDirectory services.
 * @param rawConfig - loader row config: `manimgxPath`, `outputDir`, `timeoutMs`.
 */
export function apply(ctx, rawConfig) {
  const config = normalizeConfig(rawConfig)
  registerSkills(ctx)
  registerRenderTool(ctx, config)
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
      if (match === null) { key = undefined; continue }
      const [, name, rest] = match
      if (rest === '|' || rest === '|-' || rest === '>' || rest === '>-') {
        key = name
        const block = []
        for (index += 1; index < lines.length; index += 1) {
          if (lines[index].trim() === '') { block.push(''); continue }
          if (!/^\s/.test(lines[index])) { index -= 1; break }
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

/* ------------------------------------------------------------------ */
/* Render tool                                                        */
/* ------------------------------------------------------------------ */

function detectScene(code) {
  const match = /class\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(\s*[^)]*\bScene\b[^)]*\)/.exec(code)
  return match === null ? undefined : match[1]
}

function normalizeQuality(value) {
  if (value === undefined || value === null || value === '') return 'standard'
  const quality = String(value).toLowerCase()
  if (quality in QUALITY) return quality
  throw new Error(`render_manim quality must be one of: ${Object.keys(QUALITY).join(', ')}`)
}

function normalizeResolution(value) {
  if (value === undefined || value === null || value === '') return undefined
  const resolution = String(value).trim()
  if (!/^\d{2,5}x\d{2,5}$/.test(resolution)) throw new Error('render_manim resolution must look like 1280x720')
  return resolution
}

function normalizeFps(value) {
  if (value === undefined || value === null || value === '') return undefined
  const fps = Number(value)
  if (!Number.isSafeInteger(fps) || fps < 1 || fps > 120) throw new Error('render_manim fps must be an integer between 1 and 120')
  return fps
}

function normalizeTimeout(value) {
  if (value === undefined || value === null || value === '') return undefined
  const timeout = Number(value)
  if (!Number.isSafeInteger(timeout) || timeout < 5_000 || timeout > 3_600_000) throw new Error('render_manim timeout_ms must be an integer between 5000 and 3600000')
  return timeout
}

function timestamp() {
  const now = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

function toPosix(path) {
  return path.split(sep).join('/')
}

/** Resolve the workspace directory for this call, falling back to the process cwd. */
async function sessionCwd(ctx, exec) {
  const workingDirectory = ctx.get('workingDirectory')
  if (workingDirectory !== undefined && exec.agent !== undefined) {
    try {
      const cwd = await workingDirectory.ensure(exec.agent, exec.signal)
      if (typeof cwd === 'string' && cwd !== '') return cwd
    } catch {
      // Fall through to the process cwd.
    }
  }
  return process.cwd()
}

/** Resolve the manimgx executable: config, environment, PATH, then uv tool locations. */
async function resolveBinary(config, workspace) {
  const candidates = []
  if (config.manimgxPath !== undefined) candidates.push(config.manimgxPath)
  if (typeof process.env.MANIMGX_BIN === 'string' && process.env.MANIMGX_BIN.trim() !== '') candidates.push(process.env.MANIMGX_BIN.trim())
  if (typeof process.env.PATH === 'string') {
    for (const dir of process.env.PATH.split(':')) {
      if (dir.trim() !== '') candidates.push(join(dir.trim(), 'manimgx'))
    }
  }
  if (workspace !== undefined) candidates.push(join(workspace, '.tools', 'uv-tools', 'manimgx', 'bin', 'manimgx'))
  const home = process.env.HOME
  if (typeof home === 'string' && home !== '') {
    candidates.push(join(home, '.local', 'bin', 'manimgx'))
    candidates.push(join(home, '.local', 'share', 'uv', 'tools', 'manimgx', 'bin', 'manimgx'))
    candidates.push(join(home, '.cargo', 'bin', 'manimgx'))
  }
  for (const candidate of candidates) {
    try {
      await access(candidate, constants.X_OK)
      return candidate
    } catch {
      // Try the next candidate.
    }
  }
  throw new Error(
    'render_manim cannot find the manimgx binary. Install it (uv tool install manimgx), make it available on PATH, '
    + 'or set the dsh-manim plugin config `manimgxPath` to the executable.',
  )
}

/** Run `manimgx render` and settle when the process exits. */
function runRender({ bin, cwd, sceneName, resolution, fps, preset, timeoutMs, signal }) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(bin, ['render', 'scene.py', sceneName, '-o', 'video.mp4', '-r', resolution, '--fps', String(fps), '--preset', preset], {
      cwd,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    let settled = false
    let timedOut = false
    const settle = (run) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      run()
    }
    const timer = setTimeout(() => {
      timedOut = true
      child.kill('SIGKILL')
    }, timeoutMs)
    const onAbort = () => { child.kill('SIGKILL') }
    signal?.addEventListener('abort', onAbort, { once: true })
    child.stdout.on('data', (chunk) => { stdout += String(chunk) })
    child.stderr.on('data', (chunk) => { stderr += String(chunk) })
    child.on('error', (error) => settle(() => rejectPromise(error)))
    child.on('close', (code, signalName) => {
      settle(() => {
        if (timedOut) {
          rejectPromise(new Error(`render_manim timed out after ${timeoutMs} ms. The scene is too long for this budget; raise timeout_ms or use quality "draft".`))
          return
        }
        if (signal?.aborted) {
          rejectPromise(new Error('render_manim was aborted'))
          return
        }
        if (code !== 0) {
          const tail = lastLines(stderr) || lastLines(stdout) || 'no output'
          rejectPromise(new Error(`manimgx render failed (exit ${code}${signalName === null ? '' : `, ${signalName}`}):\n${tail}`))
          return
        }
        resolvePromise({ stdout, stderr })
      })
    })
  })
}

function lastLines(text, limit = 2_500) {
  const trimmed = String(text).trim()
  if (trimmed === '') return ''
  return trimmed.length <= limit ? trimmed : `…${trimmed.slice(trimmed.length - limit)}`
}

function registerRenderTool(ctx, config) {
  ctx.tools.register({
    name: 'render_manim',
    description:
      'Render a ManimGX scene (Manim Community-style Python API imported as `import manimgx as m`) into an MP4 locally, '
      + 'with a storyboard contact sheet of play ends. Use it for math and science animation after reading the manim Composer '
      + 'planning skill and the manimgx best-practices skill. Renders happen on this machine; nothing is uploaded. '
      + 'The tool writes the scene source, the MP4, and the storyboard PNG under `.dsh-manim/` inside the workspace and returns '
      + 'their paths. On success, show the storyboard inline in your reply with `![Storyboard](<storyboard_rel>)` and offer the '
      + 'MP4 as a file with the present tool. Start with quality "draft" for a quick check, then re-render with "standard" or '
      + '"high" once the layout is right. A failed render returns the tail of the compiler/renderer log so you can fix the source.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        code: {
          type: 'string',
          description: 'Complete Python source for the scene file, including `import manimgx as m` and the Scene class.',
        },
        scene_name: {
          type: 'string',
          description: 'The Scene class to render. Omit it when the file defines exactly one Scene subclass.',
        },
        quality: {
          type: 'string',
          enum: ['draft', 'standard', 'high'],
          description: 'Render budget. draft = 960x540, 30fps, ultrafast (fast preview); standard = 1280x720, 30fps, fast; high = 1920x1080, 60fps, medium.',
        },
        resolution: {
          type: 'string',
          description: 'Override resolution as WIDTHxHEIGHT, for example 1280x720.',
        },
        fps: {
          type: 'integer',
          description: 'Override frame rate, 1 to 120.',
        },
        timeout_ms: {
          type: 'integer',
          description: 'Render budget in milliseconds before the process is killed. Defaults to the plugin config.',
        },
      },
      required: ['code'],
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          scene: { type: 'string' },
          quality: { type: 'string' },
          resolution: { type: 'string' },
          fps: { type: 'integer' },
          preset: { type: 'string' },
          duration_seconds: { type: 'number' },
          render_seconds: { type: 'number' },
          video: { type: 'string' },
          video_rel: { type: 'string' },
          storyboard: { type: 'string' },
          storyboard_rel: { type: 'string' },
          layout: { type: 'string' },
          source: { type: 'string' },
        },
        required: ['scene', 'quality', 'resolution', 'fps', 'preset', 'video', 'video_rel', 'source'],
      },
      render(args, value) {
        const lines = [
          `Rendered ${value.scene} — ${value.duration_seconds ?? '?'}s at ${value.resolution} @ ${value.fps}fps (${value.quality}).`,
          `video: ${value.video_rel}`,
        ]
        if (value.storyboard_rel !== undefined) lines.push(`storyboard: ${value.storyboard_rel}`)
        if (value.layout !== undefined) lines.push(`layout: ${value.layout}`)
        lines.push('Show the storyboard inline in your reply and offer the video as a file.')
        return [{ type: 'text', text: lines.join('\n') }]
      },
    },
    timeoutMs: config.timeoutMs + 60_000,
    isConcurrencySafe() {
      return false
    },
    async execute(args, exec) {
      const code = typeof args.code === 'string' ? args.code : ''
      if (code.trim() === '') throw new Error('render_manim requires non-empty scene source in `code`.')
      const quality = normalizeQuality(args.quality)
      const spec = QUALITY[quality]
      const resolution = normalizeResolution(args.resolution) ?? spec.resolution
      const fps = normalizeFps(args.fps) ?? spec.fps
      const timeoutMs = normalizeTimeout(args.timeout_ms) ?? config.timeoutMs
      const sceneName = typeof args.scene_name === 'string' && args.scene_name.trim() !== ''
        ? args.scene_name.trim()
        : detectScene(code)
      if (sceneName === undefined) {
        throw new Error('render_manim cannot find a Scene subclass in `code`; pass `scene_name` with the class to render.')
      }
      exec.signal?.throwIfAborted()
      const cwd = await sessionCwd(ctx, exec)
      const outDir = resolve(cwd, config.outputDir, `${timestamp()}-${sceneName}`)
      await mkdir(outDir, { recursive: true })
      const sourcePath = join(outDir, 'scene.py')
      await writeFile(sourcePath, code.endsWith('\n') ? code : `${code}\n`, 'utf8')
      const bin = await resolveBinary(config, cwd)
      const { stdout } = await runRender({ bin, cwd: outDir, sceneName, resolution, fps, preset: spec.preset, timeoutMs, signal: exec.signal })

      const videoPath = join(outDir, 'video.mp4')
      const storyboardPath = join(outDir, 'video.storyboard.png')
      let videoInfo
      try {
        videoInfo = await stat(videoPath)
      } catch {
        throw new Error('manimgx reported success but no video.mp4 was written. Check the scene source and retry.')
      }
      if (!videoInfo.isFile()) throw new Error('manimgx reported success but video.mp4 is not a regular file.')
      let storyboard = undefined
      try {
        const storyboardInfo = await stat(storyboardPath)
        if (storyboardInfo.isFile()) storyboard = storyboardPath
      } catch {
        // The storyboard is best-effort; some scenes may not produce one.
      }
      const durationMatch = /(\d+(?:\.\d+)?)\s*s,/.exec(stdout)
      const renderMatch = /rendered in (\d+(?:\.\d+)?)\s*s/.exec(stdout)
      const layoutMatch = /^layout:\s*(.+)$/m.exec(stdout)
      const value = {
        scene: sceneName,
        quality,
        resolution,
        fps,
        preset: spec.preset,
        video: videoPath,
        video_rel: toPosix(relative(cwd, videoPath)),
        source: sourcePath,
        ...durationMatch === null ? {} : { duration_seconds: Number(durationMatch[1]) },
        ...renderMatch === null ? {} : { render_seconds: Number(renderMatch[1]) },
        ...layoutMatch === null ? {} : { layout: layoutMatch[1].trim() },
        ...storyboard === undefined ? {} : {
          storyboard,
          storyboard_rel: toPosix(relative(cwd, storyboard)),
        },
      }
      return value
    },
  })
}
