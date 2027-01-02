import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { fusionModel, resolveRunModels } from './run-with-model-fallback.mjs'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
function output(file, values) {
  for (const [key, value] of Object.entries(values)) {
    const end = randomUUID()
    appendFileSync(file, key + '<<' + end + '\n' + value + '\n' + end + '\n')
  }
}
export function prepare(mode, env) {
  if (mode === 'models') {
    const modelList = [{ model: env.COLAB_MODEL }]
    if (env.FUSION_ROUTE === 'shared' && /^[a-f0-9]{40}$/.test(env.FUSION_PLUGIN_COMMIT)) modelList.push({ model: fusionModel })
    const { model, models, routes } = resolveRunModels({ selected: env.COLAB_MODEL, modelList })
    return output(env.GITHUB_OUTPUT, { model, models_json: JSON.stringify(models), routes_json: JSON.stringify(routes), skills_json: '[]' })
  }
  const input = read(env.OMGITHUB_INPUT)
  if (mode === 'prepare') return output(env.GITHUB_OUTPUT, { approved: true, issue_number: 1, target_ref: 'main', target_sha: env.GITHUB_SHA,
    request: input.prompt, labels_json: input.mobile ? '["mobile"]' : '[]' })
  if (mode !== 'restore') throw Error('Unknown project operation')
  const write = (file, bytes) => {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes, { mode: 0o600 })
  }
  for (const [path, content] of Object.entries(input.files)) write(join(env.GITHUB_WORKSPACE, path), Buffer.from(content, 'base64'))
  if (input.instructions) write(join(env.GITHUB_WORKSPACE, 'AGENTS.md'), input.instructions)
  if (input.skill) write(join(env.HOME, '.config/opencode/skills/project/SKILL.md'), '---\nname: project\ndescription: Project-specific design instructions\n---\n' + input.skill)
  output(env.GITHUB_ENV, { COLAB_MODEL: input.model })
  if (input.saved) {
    const path = join(env.RUNNER_TEMP, 'firebase-session.json')
    write(path, JSON.stringify({ ...input.saved, import_history: input.importHistory }))
    output(env.GITHUB_ENV, { RESUME_CHECKPOINT_FILE: path })
  }
  rmSync(env.OMGITHUB_INPUT)
}

// Keep the source tree separate from start.sh's validated production output.
// Never copy process files, dependency installations, local auth or tool logs.
export function collect(root) {
  const files = Object.create(null)
  let size = 0
  function walk(path) {
    for (const entry of readdirSync(join(root, path), { withFileTypes: true })) {
      if (entry.name.startsWith('.') || /^(node_modules|credentials?|secrets?|auth\.json|AGENTS\.md|.*\.log)$/i.test(entry.name)) continue
      const name = join(path, entry.name)
      if (entry.isDirectory()) walk(name)
      if (!entry.isFile()) continue
      const bytes = readFileSync(join(root, name))
      if ((size += bytes.length) > 32000000 || Object.keys(files).length >= 2000) throw Error('Project exceeds Firebase checkpoint limits')
      files[name] = bytes.toString('base64')
    }
  }
  walk('')
  return files
}

export function saveFirebase(directory, project, session, version) {
  const path = join(directory, 'checkpoint-state.json')
  const generation = (existsSync(path) ? read(path).generation : 0) + 1
  // The importer needs real V2 message IDs and model metadata. Exclude raw
  // tool I/O, reasoning, internal events and attachments from public history.
  session.messages = session.messages.filter(m => ['user','assistant'].includes(m.type)).map(m => {
    const { id, type, time } = m
    if (type === 'user') return { id, type, time, text: m.text, files: [] }
    const content = m.content.filter(p => p.type === 'text').map(({ type, text }) => ({ type, text }))
    return { id, type, time, agent: m.agent, model: m.model, content, finish: m.finish }
  })
  const state = { generation, commit: randomUUID().replaceAll('-', ''), opencode_version: version, session, files: collect(project) }
  writeFileSync(path, JSON.stringify(state), { mode: 0o600 })
  return state
}

export async function publishFirebase(env, directory, evidence, signal) {
  const checkpoint = read(join(env.OPENCODE_WEB_DIR, 'checkpoint-state.json'))
  const payload = { ...checkpoint, output: collect(directory), screenshots: ['desktop','mobile'].map(size =>
    readFileSync(join(evidence, 'final-' + size + '.png')).toString('base64')) }
  const response = await fetch(env.OMGITHUB_ORIGIN + '/api/colab/runs/' + env.GITHUB_RUN_ID + '/checkpoint', {
    method: 'POST', headers: { authorization: 'Bearer ' + env.OMGITHUB_CALLBACK_TOKEN, 'content-type': 'application/json',
      'x-omgithub-generation': env.DEPLOYMENT_GENERATION }, body: JSON.stringify(payload), signal })
  if (!response.ok) throw Error('Firebase publishing failed (HTTP ' + response.status + ')')
  const deployed = await response.json()
  writeFileSync(join(env.OPENCODE_WEB_DIR, 'deployment-result.json'), JSON.stringify({ ...deployed, generation: env.DEPLOYMENT_GENERATION, sync: 'ready' }))
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) prepare(process.argv[2], process.env)
