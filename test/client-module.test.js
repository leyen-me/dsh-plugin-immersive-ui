import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const clientFile = fileURLToPath(new URL('../client.js', import.meta.url))
const packageFile = fileURLToPath(new URL('../package.json', import.meta.url))

function loadClientDefinition() {
  let definition = null
  const window = {
    __ModuleLoader__: {
      load(value) {
        definition = value
      },
    },
  }
  vm.runInNewContext(fs.readFileSync(clientFile, 'utf8'), { window })
  return definition
}

function createFakeContext() {
  const registrations = []
  const localeRegistrations = []
  const effects = []
  const ctx = {
    effect(effect, label) {
      const dispose = effect()
      effects.push({ label, dispose })
      return dispose
    },
    locale: {
      register(ns, dicts) {
        localeRegistrations.push({ ns, dicts })
        return () => {}
      },
      bind(ns) {
        return (key, params) => {
          const template = `${ns}.${key}`
          if (params === undefined) return template
          return template.replace(/\{(\w+)\}/g, (match, name) => String(params[name] ?? match))
        }
      },
    },
    slots: {
      inject(_key, callback) {
        return callback()
      },
      register(options, component) {
        registrations.push({ options, component })
        return () => {}
      },
    },
    layout: {
      selectPanel() {},
    },
  }
  return { ctx, registrations, localeRegistrations, effects }
}

test('client module registers the sidebar entry, settings panel and conversation layer', () => {
  const definition = loadClientDefinition()
  assert.equal(definition.id, 'dsh-plugin-immersive-ui')

  const react = {
    Fragment: Symbol('Fragment'),
    createElement() {
      return null
    },
    useEffect() {},
    useLayoutEffect() {},
    useRef() {
      return { current: null }
    },
    useState(initial) {
      return [typeof initial === 'function' ? initial() : initial, () => {}]
    },
  }
  const plugin = definition.factory((name) => {
    if (name === 'react') return react
    if (name === 'react-dom') return { createPortal: () => null }
    throw new Error(`unexpected module ${name}`)
  })
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'locale', 'layout', 'theme'])

  const { ctx, registrations, localeRegistrations } = createFakeContext()
  plugin.apply(ctx)

  const byName = new Map(registrations.map((entry) => [entry.options.name, entry]))
  assert.deepEqual(
    registrations.map((entry) => entry.options.name).sort(),
    ['main', 'shell.overlay', 'sidebar.panellist'],
  )

  const sidebar = byName.get('sidebar.panellist')
  assert.equal(sidebar.options.id, 'immersive-ui')
  assert.equal(sidebar.options.order, 30)
  assert.equal(typeof sidebar.options.label, 'function')
  assert.equal(sidebar.options.label(), 'immersive-ui.panel')
  assert.equal(typeof sidebar.component, 'function')

  const main = byName.get('main')
  assert.equal(main.options.key, 'immersive-ui')
  assert.equal(main.options.locale, 'immersive-ui')
  assert.equal(typeof main.component, 'function')

  const wallpaper = byName.get('shell.overlay')
  assert.equal(wallpaper.options.id, 'immersive-ui-wallpaper')
  assert.equal(wallpaper.options.order, -100)
  assert.equal(typeof wallpaper.component, 'function')

  assert.equal(localeRegistrations.length, 1)
  assert.equal(localeRegistrations[0].ns, 'immersive-ui')
  const dicts = localeRegistrations[0].dicts
  assert.deepEqual(Object.keys(dicts.zh).sort(), Object.keys(dicts.en).sort())
  assert.equal(dicts.zh.panel, '沉浸背景')
  assert.equal(dicts.en.panel, 'Background')
  for (const value of Object.values(dicts.zh)) assert.equal(typeof value, 'string')
  for (const value of Object.values(dicts.en)) assert.equal(typeof value, 'string')
})

test('every UI string used by the client exists in both dictionaries', () => {
  const text = fs.readFileSync(clientFile, 'utf8')
  const dictionary = (name) => {
    const block = new RegExp(`const ${name} = \\{([\\s\\S]*?)\\n    \\};`).exec(text)[1]
    return new Set([...block.matchAll(/^ {6}(\w+):/gm)].map((match) => match[1]))
  }
  const zh = dictionary('zh')
  const en = dictionary('en')
  assert.deepEqual([...zh].sort(), [...en].sort())

  // Keys reach tr() directly, through conditionals, or via small helpers, so
  // every dictionary entry must be referenced as a quoted literal somewhere.
  const code = text.slice(text.indexOf('const CSS = `'))
  const unused = [...en].filter((key) => key !== 'panel' && !code.includes(`'${key}'`))
  const missing = [...code.matchAll(/\btr\('(\w+)'/g)].map((match) => match[1]).filter((key) => !en.has(key))
  assert.deepEqual(missing, [])
  assert.deepEqual(unused.filter((key) => !['image', 'video', 'saved', 'saving'].includes(key)), [])
})

test('the client manifest loads the host theme package', () => {
  const manifest = JSON.parse(fs.readFileSync(packageFile, 'utf8'))
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-theme'))
})

test('client styles use theme tokens instead of literal colours', () => {
  const text = fs.readFileSync(clientFile, 'utf8')
  const css = /const CSS = `([\s\S]*?)`;/.exec(text)[1].replace(/\/\*[\s\S]*?\*\//g, '')
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\(/i)
})
