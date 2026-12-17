import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'

const bundle = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const turn = () => new Promise((resolve) => setImmediate(resolve))
const current = (code, is_day = 1) => ({
  weather_code: code, is_day, temperature_2m: -2.5, precipitation: 1.2, snowfall: .8,
  wind_speed_10m: 12, wind_gusts_10m: 35,
})
const city = { id: 42, name: 'Springfield', admin1: 'Illinois', country: 'United States',
  latitude: 39.8013, longitude: -89.6437 }

function harness({ cached = null, desktop, desktopState, response } = {}) {
  const frames = new Map()
  const timers = new Map()
  const disposers = []
  const fixes = []
  const requests = []
  const listeners = []
  const tokens = new Map()
  const hostWrites = []
  let saved = cached
  let module
  const slots = new Map()
  let messages
  let serial = 0
  let weatherResponse = response || (async () => ({ current: current(0) }))

  function eventTarget(extra) {
    return {
      ...extra,
      addEventListener(name, callback) { listeners.push({ target: this, name, callback }) },
      removeEventListener(name, callback) {
        const index = listeners.findIndex((item) => item.target === this && item.name === name && item.callback === callback)
        if (index >= 0) listeners.splice(index, 1)
      },
      emit(name) {
        for (const item of [...listeners]) if (item.target === this && name === item.name) item.callback()
      },
    }
  }

  function element(tag) {
    return {
      tag, children: [], dataset: {}, style: {}, clientWidth: 1280, clientHeight: 800,
      setAttribute() {}, getBoundingClientRect() { return {} },
      getContext() {
        return new Proxy({}, { get: (_, key) => key === 'createRadialGradient'
          ? () => ({ addColorStop() {} }) : () => {} })
      },
      classList: new Set(),
      append(child) { this.children.push(child); child.parent = this },
      get isConnected() { return Boolean(this.parent) },
      remove() {
        if (!this.parent) return
        this.parent.children.splice(this.parent.children.indexOf(this), 1)
        this.parent = null
      },
      replaceChildren() { for (const child of [...this.children]) child.remove() },
    }
  }
  const media = eventTarget({ matches: false })
  const document = eventTarget({
    body: element('body'), head: element('head'), hidden: false,
    createElement(tag) {
      const result = element(tag)
      result.classList.remove = result.classList.delete
      return result
    },
  })
  const window = eventTarget({
    dshDesktop: desktop ? {} : undefined,
    __ModuleLoader__: { load(definition) {
      module = definition.factory(() => ({
        createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
        useSyncExternalStore: (_subscribe, get) => get(),
        useId: () => 'id',
      }))
    } },
    isSecureContext: true,
    localStorage: { getItem: () => saved, setItem: (_key, value) => { saved = value } },
    matchMedia: () => media,
    requestAnimationFrame(callback) { frames.set(++serial, callback); return serial },
    cancelAnimationFrame(id) { frames.delete(id) },
  })
  const navigator = { userAgent: desktop ? 'Electron/38' : 'Chrome',
    geolocation: { getCurrentPosition(ok, fail, options) { fixes.push({ ok, fail, options }) } } }
  const context = {
    window, document, navigator, AbortController, AbortSignal, URL, URLSearchParams,
    fetch: async (url, options) => {
      requests.push({ url, options })
      const data = url.hostname.includes('geocoding') ? { results: [city] } : await weatherResponse(url, options)
      return { ok: true, json: async () => data }
    },
    setTimeout(callback, delay) { timers.set(++serial, { callback, delay }); return serial },
    clearTimeout(id) { timers.delete(id) },
  }
  vm.runInNewContext(bundle, context)
  if (desktop) {
    assert.ok(module.inject.includes('remote') && module.inject.includes('remote.settings'))
  }
  module.apply({
    remote: { settings: {
      describe: async () => ({ ok: true, value: { namespaces: [{
        ns: 'weather-theme', revision: 1, value: { desktopState },
      }] } }),
      update: async (namespace, value) => {
        hostWrites.push({ namespace, value })
        return { ok: true, value: { revision: 2 } }
      },
    } },
    effect(callback) { disposers.push(callback()) },
    theme: { overrideTokens(name, values) {
      tokens.set(name, values)
      return () => { if (tokens.get(name) === values) tokens.delete(name) }
    } },
    slots: { inject(_name, callback) { callback() },
      register(spec, component) { slots.set(spec.name, component) } },
    locale: { register(_name, value) { messages = value; return () => { messages = null } } },
  })

  function all(node) {
    return node && typeof node === 'object'
      ? [node, ...Object.values(node.children || node).flatMap(all)]
      : []
  }
  function render(slot) { return slots.get(slot)({ t: (key) => messages.zh[key] }) }
  function tree() { return all(render('settings.general.item')) }
  function control(predicate) {
    const node = tree().find((item) => item.props && predicate(item))
    assert.ok(node, 'expected settings control')
    return node
  }
  return {
    document, window, media, navigator, fixes, requests, tokens, frames, timers, listeners, hostWrites, slots,
    response(handler) { weatherResponse = handler },
    text: () => tree().flatMap((item) => item.children || []).filter((item) => typeof item === 'string').join(' '),
    indicatorText: (slot = 'conversation.session.header.utilities') => all(render(slot))
      .flatMap((item) => item.children || []).filter((item) => typeof item === 'string').join(' '),
    saved: () => JSON.parse(saved),
    scene: () => document.body.children[0]?.children.findLast((item) => item.dataset.scene)?.dataset.scene,
    auto: (checked) => control((item) => item.props.type === 'checkbox').props.onChange({ currentTarget: { checked } }),
    preview: (value) => control((item) => item.type === 'select' && item.children.length > 1)
      .props.onChange({ currentTarget: { value } }),
    mode: (value) => control((item) => item.type === 'select' && item.children.length === 1)
      .props.onChange({ currentTarget: { value } }),
    refresh: () => control((item) => item.type === 'button' && item.children.includes('立即刷新')).props.onClick(),
    async selectCity() {
      control((item) => item.props.type === 'search').props.onChange({ currentTarget: { value: 'Springfield' } })
      control((item) => item.type === 'form').props.onSubmit({ preventDefault() {} })
      await turn()
      control((item) => item.type === 'button' && item.children.includes('Springfield · Illinois · United States'))
        .props.onClick()
      await turn()
    },
    dispose() { for (const cleanup of disposers.reverse()) cleanup() },
  }
}

const fix = (latitude, longitude) => ({ coords: { latitude, longitude } })

test('only opt-in locates, refresh uses a fresh fix and rounded coordinates', async () => {
  const app = harness()
  assert.ok(app.slots.has('settings.general.item'))
  assert.equal(app.fixes.length, 0)
  app.auto(true)
  assert.equal(app.fixes.length, 1)
  assert.equal(app.fixes[0].options.maximumAge, 0)
  app.fixes[0].ok(fix(39.905221, 116.40741))
  await turn()
  assert.equal(app.scene(), 'sun')
  assert.match(app.text(), /当前位置.*晴天.*-2.5 °C.*更新时间/)
  assert.equal(app.requests[0].url.searchParams.get('latitude'), '39.91')
  assert.equal(app.requests[0].url.searchParams.get('longitude'), '116.41')
  assert.doesNotMatch(JSON.stringify(app.saved()), /latitude|longitude|39\.905221/)
  app.response(async () => ({ current: current(0, 0) }))
  const poll = [...app.timers.values()].find(({ delay }) => delay === 900_000)
  assert.ok(poll)
  poll.callback()
  app.fixes[1].ok(fix(31.23482, 121.47811))
  await turn()
  assert.equal(app.scene(), 'night')
  assert.equal(app.requests[1].url.searchParams.get('longitude'), '121.48')
  app.dispose()
})

test('denial, timeout and missing desktop location open the city fallback', async () => {
  for (const [code, expected] of [[1, /权限被拒绝/], [3, /定位超时/], [null, /无法取得设备位置/]]) {
    const app = harness({ desktop: code === null })
    await turn()
    if (code === null) delete app.navigator.geolocation
    app.auto(true)
    if (code !== null) app.fixes[0].fail({ code })
    await turn()
    assert.match(app.text(), expected)
    assert.equal(app.requests.length, 0)
    app.response(async () => ({ current: current(63) }))
    await app.selectCity()
    assert.equal(app.scene(), 'rain')
    assert.equal(app.saved().auto, false)
    assert.match(app.text(), /Springfield · Illinois · United States/)
    if (code === null) assert.ok(app.hostWrites.length > 0)
    app.dispose()
  }
})

test('switching cities and switching off auto discard stale weather work', async () => {
  const app = harness()
  let stale
  app.response((url) => url.searchParams.get('latitude') === '12'
    ? new Promise((resolve) => { stale = resolve }) : { current: current(45) })
  app.auto(true)
  app.fixes[0].ok(fix(12, 5))
  await turn()
  const oldRequest = app.requests[0]
  await app.selectCity()
  assert.equal(oldRequest.options.signal.aborted, true)
  stale({ current: current(75) })
  await turn()
  assert.equal(app.scene(), 'fog')
  app.auto(true)
  app.auto(false)
  app.fixes[1].ok(fix(10, 10))
  await turn()
  assert.equal(app.requests.filter(({ url }) => url.searchParams.get('latitude') === '10').length, 0)
  app.dispose()
})

test('cache and timestamp survive offline refresh and desktop origin changes', async () => {
  const saved = JSON.stringify({ city: { ...city, label: city.name }, cache: { manual: {
    source: 'city:42', code: 71, day: true, temperature: -2, precipitation: .1, wind: 16, snow: .14, updated: Date.now(),
  } } })
  for (const options of [{ cached: saved }, { desktop: true, desktopState: saved }]) {
    const app = harness({ ...options, response: async () => { throw new Error('offline') } })
    await turn()
    assert.equal(app.scene(), 'snow')
    assert.match(app.text(), /最近一次成功结果/)
    assert.match(app.text(), /更新时间/)
    assert.match(app.indicatorText(), /雪天.*缓存/)
    app.dispose()
  }
})

test('rapid desktop settings changes persist the latest selection', async () => {
  const app = harness({ desktop: true })
  await turn()
  app.mode('static')
  app.mode('off')
  app.mode('animated')
  await turn()
  assert.equal(app.hostWrites.length, 1)
  assert.equal(JSON.parse(app.hostWrites[0].value.desktopState).mode, 'animated')
  app.dispose()
})

test('conversation labels distinguish real and preview weather and each scene styles the composer', async () => {
  const app = harness()
  assert.ok(app.slots.has('shell.overlay'))
  assert.equal(app.indicatorText(), '')
  app.response(async () => ({ current: current(63) }))
  await app.selectCity()
  assert.match(app.indicatorText(), /雨天.*-2.5 °C/)
  assert.match(app.indicatorText('conversation.hero.options'), /雨天.*-2.5 °C/)

  const backgrounds = new Set()
  const outlines = new Set()
  for (const [scene, label] of Object.entries({ sun: '晴天', night: '晴夜', rain: '雨天', snow: '雪天', fog: '雾天' })) {
    app.preview(scene)
    assert.match(app.indicatorText(), new RegExp(label + '.*预览'))
    assert.doesNotMatch(app.indicatorText(), /°C/)
    const palette = app.tokens.get('dsh-weather-theme-plugin')
    backgrounds.add(palette['--dsw-specific-input-major'].light)
    outlines.add(palette['--dsw-weather-rim'].dark)
  }
  assert.equal(backgrounds.size, 5)
  assert.equal(outlines.size, 5)
  app.mode('off')
  assert.equal(app.tokens.size, 0)
  assert.match(app.indicatorText(), /雨天.*-2.5 °C/)
  assert.doesNotMatch(app.indicatorText(), /预览/)
  app.dispose()
})

test('all preview scenes, static, reduced motion, hidden page and stop cleanup', async () => {
  const app = harness()
  for (const scene of ['sun', 'night', 'rain', 'snow', 'fog']) {
    app.preview(scene)
    assert.equal(app.scene(), scene)
    assert.equal(app.tokens.size, 1)
  }
  app.preview('snow')
  assert.equal(app.frames.size, 1)
  app.media.matches = true
  app.media.emit('change')
  assert.equal(app.frames.size, 0)
  assert.match(app.text(), /减少动态效果/)
  app.media.matches = false
  app.media.emit('change')
  assert.equal(app.frames.size, 1)
  app.document.hidden = true
  app.document.emit('visibilitychange')
  assert.equal(app.frames.size, 0)
  app.document.hidden = false
  app.document.emit('visibilitychange')
  assert.equal(app.frames.size, 1)
  app.mode('static')
  assert.equal(app.scene(), 'snow')
  assert.equal(app.frames.size, 0)
  app.mode('off')
  assert.equal(app.scene(), undefined)
  assert.equal(app.tokens.size, 0)
  app.mode('animated')
  app.auto(true)
  assert.ok(app.timers.size > 0)
  app.dispose()
  app.fixes[0].ok(fix(10, 10))
  await turn()
  assert.equal(app.requests.length, 0)
  assert.equal(app.document.head.children.length, 0)
  assert.equal(app.document.body.children.length, 0)
  assert.equal(app.frames.size + app.timers.size + app.tokens.size + app.listeners.length, 0)
})

