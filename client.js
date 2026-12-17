window.__ModuleLoader__.load({
  id: 'dsh-weather-theme-plugin',
  factory(require) {
    const { createElement: h, useId, useSyncExternalStore } = require('react')
    const name = 'dsh-weather-theme-plugin'
    const inject = ['theme', 'slots', 'locale', 'remote', 'remote.settings']
    const storageKey = name + ':v1'
    const settingsSlot = 'settings.general.item'
    const weatherSlots = ['conversation.session.header.utilities', 'conversation.hero.options']
    const refreshInterval = 15 * 60_000
    const settingsNamespace = 'weather-theme'
    const locationTimeout = 12_000
    const modes = ['animated', 'static', 'off']
    const previewWeather = {
      sun: { code: 0, day: true },
      night: { code: 0, day: false },
      rain: { code: 65, day: true, precipitation: 2.5, snow: 0, wind: 48 },
      snow: { code: 73, day: true, precipitation: 1, snow: 1.2, wind: 34 },
      fog: { code: 45, day: true },
    }

    const messages = {
      zh: {
        title: '天气主题', auto: '自动定位', location: '当前位置', manual: '手动选城市',
        search: '搜索', city: '城市名称', placeholder: '例如 北京 或 Paris',
        searchEmpty: '未找到城市，试试完整名称或拼音。', searchFailed: '城市搜索失败，请稍后再试。',
        searchShort: '请输入至少两个字符。', searching: '正在搜索城市…',
        refresh: '立即刷新', locating: '正在请求设备位置…', loading: '正在更新天气…',
        denied: '定位权限被拒绝。可允许定位后重试，或手动选城市。',
        timeout: '定位超时。可重试或手动选城市。',
        unavailable: '当前宿主无法取得设备位置。请手动选城市，或检查系统定位设置后重试。',
        insecure: '当前页面无法使用定位。请使用 HTTPS、localhost，或手动选城市。',
        failed: '天气更新失败。', cached: '正在显示最近一次成功结果。',
        saved: '正在显示缓存天气。', choose: '开启自动定位或手动选城市，即可联动天气。',
        updated: '更新时间', mode: '效果', animated: '动态', static: '静态', off: '关闭效果',
        reduced: '已按系统设置减少动态效果。', preview: '预览天气', live: '跟随当地天气',
        previewTag: '预览', cacheTag: '缓存',
        sun: '晴天', night: '晴夜', rain: '雨天', snow: '雪天', fog: '雾天',
        mostly: '大致晴朗', partly: '局部多云', cloudy: '阴天', drizzle: '毛毛雨',
        freezing: '冻雨', showers: '阵雨', snowShowers: '阵雪', storm: '雷暴',
        unknown: '未知天气', source: '天气数据', locations: '城市数据',
        storageFailed: '桌面设置同步失败，本窗口仍可使用。', storageLoading: '正在读取桌面设置…',
      },
      en: {
        title: 'Weather theme', auto: 'Automatic location', location: 'Current location', manual: 'Choose a city',
        search: 'Search', city: 'City name', placeholder: 'e.g. Beijing or Paris',
        searchEmpty: 'No matching cities. Try the full name.', searchFailed: 'City search failed. Try again later.',
        searchShort: 'Enter at least two characters.', searching: 'Searching for cities…',
        refresh: 'Refresh now', locating: 'Requesting device location…', loading: 'Updating weather…',
        denied: 'Location permission was denied. Allow access and retry, or choose a city.',
        timeout: 'Location timed out. Retry or choose a city.',
        unavailable: 'Device location is unavailable here. Choose a city or check system location settings.',
        insecure: 'This page cannot use geolocation. Use HTTPS or localhost, or choose a city.',
        failed: 'Weather update failed.', cached: 'Showing the last successful result.',
        saved: 'Showing cached weather.', choose: 'Enable automatic location or choose a city to follow its weather.',
        updated: 'Updated', mode: 'Effects', animated: 'Dynamic', static: 'Static', off: 'Effects off',
        reduced: 'System reduced-motion preference is active.', preview: 'Preview weather', live: 'Follow local weather',
        previewTag: 'Preview', cacheTag: 'Cached',
        sun: 'Clear', night: 'Clear night', rain: 'Rain', snow: 'Snow', fog: 'Fog',
        mostly: 'Mostly clear', partly: 'Partly cloudy', cloudy: 'Overcast', drizzle: 'Drizzle',
        freezing: 'Freezing rain', showers: 'Rain showers', snowShowers: 'Snow showers', storm: 'Thunderstorm',
        unknown: 'Unknown weather', source: 'Weather data', locations: 'City data',
        storageFailed: 'Desktop settings could not sync. This window can still be used.',
        storageLoading: 'Loading desktop settings…',
      },
    }

    const scenes = {
      sun: [
        'radial-gradient(circle at 87% 12%, #fff8db 0 24px, #ffde84 26px, #ffb55c 54px, transparent 190px), radial-gradient(ellipse at 100% 0%, #ffce7d, transparent 56%), linear-gradient(153deg,#72bbfa,#d8f0ff 54%,#ffca93)',
        '#f3f5ef', '#222539', '#e3f0f7', '#29374a',
        ['#fff7e7', '#674003', '#b5651e'], ['#332a20', '#ffdb9b', '#e8a44d'],
      ],
      night: [
        'radial-gradient(circle at 86% 13%, #e9efff 0 19px, #9eabea 22px, #637ad17a 25px, transparent 86px), radial-gradient(ellipse at 100% 6%, #303978, transparent 52%), linear-gradient(141deg,#07142e,#192956 62%,#534d91)',
        '#e4e9fc', '#11172c', '#d8e0f6', '#192443',
        ['#eaeaff', '#353779', '#6764bb'], ['#212343', '#e1dcff', '#a39cf5'],
      ],
      cloud: [
        'radial-gradient(ellipse 43% 26% at 92% 3%, #f0f3fc, transparent 90%), radial-gradient(ellipse at 80% 0%, #9aaac7, transparent 53%), linear-gradient(150deg,#7585a3,#b9c3d4 65%,#dae3ec)',
        '#e7edf3', '#202735', '#dce5ee', '#1a293c',
        ['#edf0f5', '#37465d', '#73839d'], ['#293344', '#dfe7f5', '#9baac3'],
      ],
      rain: [
        'radial-gradient(ellipse 54% 23% at 85% 102%, #68e0e7, transparent), radial-gradient(ellipse at 90% 8%, #164f68, transparent 53%), linear-gradient(163deg,#122c41,#347992 64%,#17485f)',
        '#dceef2', '#112732', '#d3e8ef', '#17303f',
        ['#e2f5f7', '#0b505e', '#328d9c'], ['#142e39', '#adf1f2', '#5dcad7'],
      ],
      snow: [
        'radial-gradient(ellipse at 95% 4%, #b9eaff, transparent 46%), radial-gradient(ellipse at 2% 93%, #b9a0f1, transparent 53%), linear-gradient(135deg,#547ba5,#98cdea 62%,#edf8ff)',
        '#ebf4ff', '#1d253c', '#e2eafc', '#23314d',
        ['#eff7ff', '#294e83', '#648cc5'], ['#23334b', '#d0ecff', '#8db8ee'],
      ],
      fog: [
        'radial-gradient(ellipse at 75% 89%, #dfe5c9, transparent 52%), linear-gradient(165deg,#576a62,#9caf9f 61%,#cbd0b7)',
        '#ecefe4', '#222c28', '#e2e8d9', '#28372f',
        ['#eef3e7', '#3c542e', '#73895c'], ['#28362c', '#dbeecb', '#a3b987'],
      ],
    }
    const weatherIcons = { sun: '☀︎', night: '☾', cloud: '☁︎', rain: '☂︎', snow: '❄︎', fog: '≋' }
    const composerLights = {
      sun: '86% 0%', night: '95% 12%', cloud: '48% 0%',
      rain: '100% 98%', snow: '3% 0%', fog: '51% 100%',
    }

    const styles = `
      #dsh-weather-sky, #dsh-weather-sky * { pointer-events: none; }
      #dsh-weather-sky { position: fixed; inset: 0; z-index: 2; overflow: hidden; user-select: none; }
      #dsh-weather-sky .dsh-weather-scene {
        position: absolute; inset: 0; opacity: 0; transition: opacity .55s ease;
        mask-image: radial-gradient(ellipse 58% 58% at 50% 48%, rgb(0 0 0 / .1) 30%,
          rgb(0 0 0 / .21) 58%, #000 100%);
      }
      #dsh-weather-sky .is-current { opacity: .72; }
      body[data-ds-dark-theme] #dsh-weather-sky .is-current { opacity: .8; }
      #dsh-weather-sky .dsh-weather-scene canvas { position: absolute; width: 100%; height: 100%; inset: 0; }
      #dsh-weather-sky [data-scene="rain"]::before {
        content: ""; position: absolute; inset: 73% -8% -6%;
        background: repeating-linear-gradient(176deg, transparent 0 22px, #a2e5f244 23px, transparent 26px 39px);
        mask-image: linear-gradient(transparent, #000);
      }
      #dsh-weather-sky .dsh-weather-fog {
        position: absolute; inset: -18% -25%;
        background: radial-gradient(ellipse 55% 16% at 26% 66%, #ddebe8cc, transparent),
          radial-gradient(ellipse 54% 13% at 74% 42%, #b6d1cfb3, transparent),
          radial-gradient(ellipse 64% 19% at 69% 83%, #dce5e3aa, transparent);
      }
      #dsh-weather-sky .dsh-weather-fog + .dsh-weather-fog {
        transform: scale(1.1) translateX(-12%);
        background: radial-gradient(ellipse 62% 14% at 60% 52%, #eaf2e9af, transparent),
          radial-gradient(ellipse 54% 14% at 15% 77%, #dce7ec9c, transparent);
      }
      #dsh-weather-sky[data-motion="on"] [data-scene="fog"].is-current .dsh-weather-fog {
        animation: dsh-weather-drift 27s ease-in-out infinite alternate;
      }
      #dsh-weather-sky[data-motion="on"] [data-scene="fog"].is-current .dsh-weather-fog + .dsh-weather-fog {
        animation-duration: 41s; animation-direction: alternate-reverse;
      }
      #dsh-weather-sky[data-hidden="true"] .dsh-weather-fog { animation-play-state: paused !important; }
      #dsh-weather-sky[data-mode="static"] .dsh-weather-scene,
      #dsh-weather-sky[data-hidden="true"] .dsh-weather-scene { transition: none; }
      @keyframes dsh-weather-drift { from { transform: translate(-8%, 2%) scale(1.05); }
        to { transform: translate(9%, -2%) scale(1.13); } }
      @media (prefers-reduced-motion: reduce) {
        #dsh-weather-sky .dsh-weather-scene { transition: none; }
        #dsh-weather-sky .dsh-weather-fog { animation: none !important; }
      }
      body:has(> #dsh-weather-sky) [data-composer-card] {
        --dsw-elevation-stroke-color: var(--dsw-weather-rim);
        background-image: radial-gradient(ellipse at var(--dsw-weather-light-origin),
          color-mix(in srgb, var(--dsw-weather-rim) 23%, transparent), transparent 66%);
        box-shadow: var(--dsw-elevation-soft), inset 0 0 0 1px
          color-mix(in srgb, var(--dsw-weather-rim) 68%, transparent);
      }
      body:has(> #dsh-weather-sky) [data-composer-card]:focus-within {
        box-shadow: var(--dsw-elevation-soft), inset 0 0 0 2px var(--dsw-weather-rim);
      }
      .dsh-weather-indicator {
        box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%;
        border: 1px solid color-mix(in srgb, var(--dsw-weather-rim, currentColor) 44%, transparent);
        border-radius: 999px; padding: 3px 9px;
        color: var(--dsw-weather-ink, var(--dsw-alias-label-secondary));
        background: var(--dsw-weather-surface, var(--dsw-alias-bg-layer-2));
        font-size: 12px; line-height: 18px; white-space: nowrap;
      }
      .dsh-weather-indicator > :first-child { font-size: 15px; line-height: 1; }
      .dsh-weather-indicator strong { font-weight: 650; }
      .dsh-weather-indicator small { font-size: .92em; }
      .dsh-weather-indicator--shell { display: none; }
      body:has([data-composer-card]):not(:has(.dsh-weather-indicator--conversation)) .dsh-weather-indicator--shell {
        display: inline-flex; position: fixed; inset-block-start: 64px; inset-inline-end: 18px; pointer-events: none;
      }
      @media (max-width: 480px) {
        .dsh-weather-indicator .dsh-weather-temperature { display: none; }
      }
      .dsh-weather-setting { color: var(--dsw-alias-label-primary); display: grid; gap: 10px;
        padding: 13px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dsh-weather-setting h3, .dsh-weather-setting p { margin: 0; }
      .dsh-weather-setting h3 { font-size: inherit; font-weight: 600; }
      .dsh-weather-setting .dsh-weather-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; }
      .dsh-weather-setting .dsh-weather-meta { color: var(--dsw-alias-label-secondary); font-size: .86em; }
      .dsh-weather-setting button, .dsh-weather-setting select, .dsh-weather-setting input[type="search"] {
        border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2);
        color: inherit; font: inherit; padding: 5px 9px; border-radius: 7px; max-width: 100%; }
      .dsh-weather-setting button, .dsh-weather-setting summary, .dsh-weather-setting select { cursor: pointer; }
      .dsh-weather-setting button:disabled { cursor: default; opacity: .55; }
      .dsh-weather-setting :focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
      .dsh-weather-setting a { color: var(--dsw-alias-state-business-primary); text-decoration: underline; }
      .dsh-weather-setting details[open] summary { margin-bottom: 8px; }
      .dsh-weather-setting ul { padding: 0; margin: 7px 0 0; display: grid; gap: 4px; list-style: none; }
      .dsh-weather-setting li button { width: 100%; text-align: start; overflow-wrap: anywhere; }
      .dsh-weather-setting input[type="search"] { flex: 1; min-width: 9em; }
    `

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

    function condition(code, day) {
      if (code === 0) return [day ? 'sun' : 'night', day ? 'sun' : 'night']
      if (code === 1) return [day ? 'sun' : 'night', 'mostly']
      if (code === 2) return [day ? 'cloud' : 'night', 'partly']
      if (code === 3) return ['cloud', 'cloudy']
      if ([45, 48].includes(code)) return ['fog', 'fog']
      if ([51, 53, 55].includes(code)) return ['rain', 'drizzle']
      if ([56, 57, 66, 67].includes(code)) return ['rain', 'freezing']
      if ([61, 63, 65].includes(code)) return ['rain', 'rain']
      if ([80, 81, 82].includes(code)) return ['rain', 'showers']
      if ([71, 73, 75, 77].includes(code)) return ['snow', 'snow']
      if ([85, 86].includes(code)) return ['snow', 'snowShowers']
      if ([95, 96, 97, 99].includes(code)) return ['rain', 'storm']
      return ['cloud', 'unknown']
    }

    function coordinates(latitude, longitude) {
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null
      return { latitude: Number(latitude.toFixed(2)), longitude: Number(longitude.toFixed(2)) }
    }

    function cityRecord(value) {
      if (!value || !Number.isSafeInteger(value.id) || typeof value.name !== 'string' || !value.name.trim()) return null
      const point = coordinates(value.latitude, value.longitude)
      if (!point) return null
      const label = [value.name, value.admin1, value.admin2, value.country || value.country_code]
        .filter((part) => typeof part === 'string' && part.trim())
        .map((part) => part.trim().slice(0, 100))
      return { id: value.id, name: label[0], label: [...new Set(label)].join(' · '), ...point }
    }

    function validReading(value) {
      return value && typeof value.source === 'string' && typeof value.day === 'boolean' &&
        Number.isInteger(value.code) && ['temperature', 'precipitation', 'snow', 'wind', 'updated'].every(
          (key) => Number.isFinite(value[key]),
        ) && value.updated > 0 && value.updated <= 8.64e15
    }

    function restore(raw) {
      let data
      try { data = JSON.parse(raw) } catch { /* Missing or invalid storage. */ }
      const storedCity = data?.city
      const city = cityRecord(storedCity)
      if (city && typeof storedCity.label === 'string') city.label = storedCity.label.slice(0, 410)
      const cache = {}
      if (validReading(data?.cache?.auto) && data.cache.auto.source === 'auto') cache.auto = data.cache.auto
      if (city && validReading(data?.cache?.manual) && data.cache.manual.source === 'city:' + city.id) {
        cache.manual = data.cache.manual
      }
      return { auto: data?.auto === true, city, cache, mode: modes.includes(data?.mode) ? data.mode : 'animated' }
    }

    function devicePosition(signal) {
      return new Promise((resolve, reject) => {
        if (!window.isSecureContext) return reject('insecure')
        if (!navigator.geolocation) return reject('unavailable')
        if (signal.aborted) return reject('aborted')
        function finish(callback, value) {
          clearTimeout(timer)
          signal.removeEventListener('abort', onAbort)
          callback(value)
        }
        function onAbort() { finish(reject, 'aborted') }
        const timer = setTimeout(() => finish(reject, 'timeout'), locationTimeout + 1000)
        signal.addEventListener('abort', onAbort, { once: true })
        try {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const point = coordinates(position.coords.latitude, position.coords.longitude)
              if (point) finish(resolve, point)
              else finish(reject, 'unavailable')
            },
            (error) => finish(reject, ({ 1: 'denied', 2: 'unavailable', 3: 'timeout' })[error.code] || 'unavailable'),
            { enableHighAccuracy: false, timeout: locationTimeout, maximumAge: 0 },
          )
        } catch {
          finish(reject, 'unavailable')
        }
      })
    }

    async function requestJson(url, signal) {
      const response = await fetch(url, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
      })
      if (!response.ok) throw new Error('weather service request failed')
      return response.json()
    }

    async function fetchWeather(point, source, signal) {
      const url = new URL('https://api.open-meteo.com/v1/forecast')
      url.search = new URLSearchParams({
        latitude: point.latitude, longitude: point.longitude, temperature_unit: 'celsius',
        wind_speed_unit: 'kmh', precipitation_unit: 'mm',
        current: 'weather_code,is_day,temperature_2m,precipitation,snowfall,wind_speed_10m,wind_gusts_10m',
      })
      const { current } = await requestJson(url, signal)
      if (!current || ![0, 1].includes(current.is_day)) throw new Error('invalid weather reading')
      const reading = {
        source, code: current.weather_code, day: current.is_day === 1, temperature: current.temperature_2m,
        precipitation: current.precipitation, snow: current.snowfall ?? 0,
        wind: Math.max(current.wind_speed_10m ?? 0, current.wind_gusts_10m ?? 0), updated: Date.now(),
      }
      if (!validReading(reading)) throw new Error('invalid weather reading')
      return reading
    }

    function createStore(ctx, reduced) {
      let browserValue
      try { browserValue = window.localStorage.getItem(storageKey) } catch { /* Storage can be disabled. */ }
      let data = restore(browserValue)
      const desktop = Boolean(window.dshDesktop || window.desktopChrome || /Electron\//i.test(navigator.userAgent))
      const subscribers = new Set()
      let snapshot = {
        ...data, reduced, preview: '', weatherStatus: '', locationIssue: '', searchStatus: '', results: [], query: '',
        manualOpen: false, storageStatus: desktop ? 'storageLoading' : '',
      }
      let stopped = false
      let weatherRequest, searchRequest, refreshTimer
      let saveQueue = Promise.resolve()
      let saveVersion = 0
      let revision

      function update(patch) {
        if (stopped) return
        snapshot = { ...snapshot, ...patch }
        for (const listener of subscribers) listener()
      }

      async function readDesktop() {
        const response = await ctx.remote.settings.describe()
        const entry = response.ok && response.value.namespaces.find((item) => item.ns === settingsNamespace)
        if (!entry) throw new Error('weather settings are unavailable')
        revision = entry.revision
        return entry.value?.desktopState
      }

      function save(patch) {
        data = { ...data, ...patch }
        update(patch)
        const value = JSON.stringify(data)
        try { window.localStorage.setItem(storageKey, value) } catch { /* The in-memory state remains usable. */ }
        if (!desktop) return
        const version = ++saveVersion
        saveQueue = saveQueue.then(async () => {
          if (stopped || version !== saveVersion) return
          try {
            if (revision === undefined) await readDesktop()
            if (stopped || version !== saveVersion) return
            let result = await ctx.remote.settings.update(settingsNamespace, { desktopState: value }, revision)
            if (!result.ok && result.error.code === 'settings/conflict') {
              await readDesktop()
              if (stopped || version !== saveVersion) return
              result = await ctx.remote.settings.update(settingsNamespace, { desktopState: value }, revision)
            }
            if (!result.ok) throw new Error('weather settings could not be saved')
            revision = result.value.revision
            update({ storageStatus: '' })
          } catch {
            revision = undefined
            update({ storageStatus: 'storageFailed' })
          }
        })
      }

      function activeReading() {
        // A manual result remains a fallback only while automatic positioning is enabled.
        return data.auto ? data.cache.auto || data.cache.manual : data.cache.manual
      }

      function schedule() {
        clearTimeout(refreshTimer)
        if (!stopped && (data.auto || data.city)) refreshTimer = setTimeout(refresh, refreshInterval)
      }

      async function refresh() {
        if (stopped || snapshot.storageStatus === 'storageLoading') return
        clearTimeout(refreshTimer)
        weatherRequest?.abort()
        if (!data.auto && !data.city) {
          update({ weatherStatus: '', locationIssue: '' })
          return
        }
        const request = new AbortController()
        const { signal } = request
        weatherRequest = request
        const { auto, city } = data
        let locationIssue = ''
        let point = city
        let source = city ? 'city:' + city.id : ''
        try {
          if (auto) {
            update({ weatherStatus: 'locating', locationIssue: '' })
            try {
              point = await devicePosition(signal)
              source = 'auto'
            } catch (error) {
              if (signal.aborted) return
              locationIssue = error
              update({ manualOpen: true, locationIssue, weatherStatus: '' })
            }
          }
          if (signal.aborted || !point) return
          update({ weatherStatus: 'loading', locationIssue })
          const reading = await fetchWeather(point, source, signal)
          if (signal.aborted) return
          const cache = { ...data.cache, [source === 'auto' ? 'auto' : 'manual']: reading }
          if (locationIssue) delete cache.auto
          save({ cache })
          update({ weatherStatus: '' })
        } catch {
          if (!signal.aborted) update({ weatherStatus: 'failed' })
        } finally {
          if (weatherRequest === request) {
            weatherRequest = undefined
            schedule()
          }
        }
      }

      function setAuto(auto) {
        if (data.auto === auto) return
        weatherRequest?.abort()
        const cache = { ...data.cache }
        if (!auto) delete cache.auto
        save({ auto, cache })
        void refresh()
      }

      function selectCity(city) {
        weatherRequest?.abort()
        searchRequest?.abort()
        const manual = data.cache.manual
        const cache = manual?.source === 'city:' + city.id ? { manual } : {}
        save({ city, auto: false, cache })
        update({ manualOpen: false, results: [], query: '', searchStatus: '' })
        void refresh()
      }

      function setQuery(query) {
        searchRequest?.abort()
        update({ query, results: [], searchStatus: '' })
      }

      async function search(language) {
        searchRequest?.abort()
        const query = snapshot.query.trim()
        if ([...query].length < 2) {
          update({ results: [], searchStatus: 'searchShort' })
          return
        }
        const request = new AbortController()
        const { signal } = request
        searchRequest = request
        const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
        url.search = new URLSearchParams({ name: query, count: 8, language, format: 'json' })
        update({ results: [], searchStatus: 'searching' })
        try {
          const json = await requestJson(url, signal)
          if (signal.aborted) return
          const results = (json.results ?? []).map(cityRecord).filter(Boolean)
          update({ results, searchStatus: results.length ? '' : 'searchEmpty' })
        } catch {
          if (!signal.aborted) update({ searchStatus: 'searchFailed' })
        } finally {
          if (searchRequest === request) searchRequest = undefined
        }
      }

      async function start() {
        if (desktop) {
          try {
            const value = await readDesktop()
            if (stopped) return
            if (value) data = restore(value)
            update({ ...data, storageStatus: '' })
          } catch {
            update({ storageStatus: 'storageFailed' })
          }
        }
        if (activeReading()) update({ weatherStatus: 'saved' })
        void refresh()
      }

      return {
        subscribe(listener) {
          subscribers.add(listener)
          return () => subscribers.delete(listener)
        },
        getSnapshot: () => snapshot,
        activeReading, start, setAuto, selectCity, refresh, search, setQuery,
        setManualOpen: (manualOpen) => update({ manualOpen }),
        setMode: (mode) => save({ mode }),
        setReduced: (reduced) => update({ reduced }),
        setPreview: (preview) => update({ preview }),
        dispose() {
          stopped = true
          clearTimeout(refreshTimer)
          weatherRequest?.abort()
          searchRequest?.abort()
          subscribers.clear()
        },
      }
    }

    // Adapted from dsh-winter-theme-plugin, with the same three snow depths.
    const snowDepths = [
      { count: 155, minSize: 0.8, maxSize: 2.7, fall: 46, wind: 0.68, opacity: 0.38 },
      { count: 48, minSize: 4, maxSize: 24, fall: 86, wind: 1.05, opacity: 0.62 },
      { count: 15, minSize: 25, maxSize: 88, fall: 160, wind: 1.55, opacity: 0.55 },
    ]
    const rainDepths = [
      { count: 105, minSize: 8, maxSize: 18, fall: 350, wind: 0.72, opacity: 0.28 },
      { count: 53, minSize: 18, maxSize: 42, fall: 640, wind: 0.95, opacity: 0.55 },
      { count: 17, minSize: 40, maxSize: 75, fall: 960, wind: 1.25, opacity: 0.74 },
    ]

    function drawCrystal(brush) {
      brush.translate(96, 96)
      brush.scale(1.92, 1.92)
      brush.strokeStyle = '#e2f6ff'
      brush.lineWidth = 1.8
      brush.lineCap = 'round'
      brush.lineJoin = 'round'
      for (let arm = 0; arm < 6; arm++) {
        brush.rotate(Math.PI / 3)
        brush.beginPath()
        brush.moveTo(0, -7)
        brush.lineTo(0, -45)
        brush.moveTo(-3, -39)
        brush.lineTo(0, -45)
        brush.lineTo(3, -39)
        brush.moveTo(-6, -4)
        brush.lineTo(0, -7)
        brush.lineTo(6, -4)
        for (const [stem, width] of [[13, 8], [23, 10], [34, 5]]) {
          brush.moveTo(-width, -stem - width)
          brush.lineTo(0, -stem)
          brush.lineTo(width, -stem - width)
        }
        brush.stroke()
      }
    }

    function createParticles(element, scene, reading) {
      const canvas = document.createElement('canvas')
      const brush = canvas.getContext('2d')
      if (!brush) return
      element.append(canvas)
      const snow = scene === 'snow'
      const stars = scene === 'night'
      const sprite = document.createElement('canvas')
      const haze = document.createElement('canvas')
      if (snow) {
        sprite.width = sprite.height = 192
        drawCrystal(sprite.getContext('2d'))
        haze.width = haze.height = 96
        const glow = haze.getContext('2d')
        const gradient = glow.createRadialGradient(48, 48, 2, 48, 48, 48)
        gradient.addColorStop(0, 'rgb(227 249 255 / .7)')
        gradient.addColorStop(.28, 'rgb(214 243 255 / .26)')
        gradient.addColorStop(1, 'rgb(206 238 255 / 0)')
        glow.fillStyle = gradient
        glow.fillRect(0, 0, 96, 96)
      }
      let width, height, particles, measuredReading
      let elapsed = 2.5
      let frame = null
      let previous = null

      function resize() {
        const nextWidth = canvas.clientWidth
        const nextHeight = canvas.clientHeight
        if (!nextWidth || !nextHeight) return
        if (nextWidth === width && nextHeight === height && measuredReading === reading) return
        width = nextWidth
        height = nextHeight
        measuredReading = reading
        // Bound the backing store on large and high-DPI displays.
        const ratio = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(3_500_000 / (width * height)))
        canvas.width = Math.max(1, Math.round(width * ratio))
        canvas.height = Math.max(1, Math.round(height * ratio))
        brush.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
        const surface = clamp(width * height / 840_000, .48, 1.45)
        const amount = snow ? reading.snow : reading.precipitation
        const intensity = clamp(Math.sqrt(Math.max(0, amount ?? 0)), 0, 2)
        const wind = clamp((reading.wind || 0) / 80, 0, 1)
        const density = .26 + intensity * .45 + wind * (snow ? .36 : .15)
        const depths = stars ? [{ count: 150, minSize: .35, maxSize: 1.65, opacity: .8 }]
          : snow ? snowDepths : rainDepths
        particles = depths.flatMap((depth, layer) => Array.from({
          length: Math.max(1, Math.round(depth.count * surface * (stars ? 1 : density))),
        }, (_, index) => {
          const max = snow && layer === 2 ? depth.minSize + (depth.maxSize - depth.minSize) *
            clamp(.12 + intensity * .32 + wind * .42, 0, 1) : depth.maxSize
          return {
            layer, depth, x: Math.random() * width, y: Math.random() * height,
            size: depth.minSize + Math.random() ** 1.2 * (max - depth.minSize),
            speed: .72 + Math.random() * .68, phase: Math.random() * Math.PI * 2,
            spin: (Math.random() - .5) * 1.5, diffuse: layer === 2 && index % 3 === 0,
          }
        }))
      }

      function paint(delta) {
        if (!particles) return
        elapsed += delta
        const gust = (0.5 - 0.5 * Math.cos(elapsed * .72)) ** 2
        const wind = clamp(reading.wind || 0, 0, 115)
        const snowWind = 12 + wind * (1.5 + gust * 1.25)
        brush.clearRect(0, 0, width, height)
        brush.fillStyle = '#e4f6ff'
        brush.strokeStyle = '#dcf5ff'
        brush.lineCap = 'round'
        for (const particle of particles) {
          const { layer, depth, size, speed, phase } = particle
          const { x, y } = particle
          brush.globalAlpha = depth.opacity * (0.54 + speed * .3)
          if (stars) {
            brush.globalAlpha *= .76 + .24 * Math.sin(phase + elapsed * speed)
            brush.beginPath()
            brush.arc(x, y, size, 0, Math.PI * 2)
            brush.fill()
            continue
          }
          const vertical = depth.fall * speed * (snow ? .75 + gust * .25 + wind / 190 : 1)
          const horizontal = snow
            ? snowWind * depth.wind * speed + Math.sin(elapsed * 1.45 + phase) * (5 + layer * 7)
            : vertical * depth.wind * (.15 + wind / 158)
          if (snow && layer > 0) {
            brush.save()
            brush.translate(x, y)
            brush.rotate(phase + elapsed * particle.spin)
            brush.drawImage(particle.diffuse ? haze : sprite, -size / 2, -size / 2, size, size)
            brush.restore()
          } else {
            const trail = snow ? .012 + gust * .023 : size / vertical
            brush.lineWidth = snow ? size * .54 : .6 + layer * .67
            brush.beginPath()
            brush.moveTo(x - horizontal * trail, y - vertical * trail)
            brush.lineTo(x, y)
            brush.stroke()
          }
          particle.x += horizontal * delta
          particle.y += vertical * delta
          if (particle.x > width + size) particle.x = -size
          if (particle.x < -size) particle.x = width + size
          if (particle.y > height + size) {
            particle.y = -size
            particle.x = Math.random() * width
          }
        }
      }

      function loop(now) {
        paint(previous === null ? 0 : Math.min(.05, (now - previous) / 1000))
        previous = now
        frame = window.requestAnimationFrame(loop)
      }

      function pause() {
        if (frame !== null) window.cancelAnimationFrame(frame)
        frame = previous = null
      }

      return {
        pause,
        render(next, animated) {
          reading = next
          resize()
          paint(0)
          if (animated && frame === null) frame = window.requestAnimationFrame(loop)
          if (!animated) pause()
        },
      }
    }

    function palette(scene, day) {
      const [, lightBase, darkBase, lightPanel, darkPanel, light, dark] = scenes[scene]
      const base = day || scene === 'night' ? darkBase : 'color-mix(in srgb, ' + darkBase + ' 72%, #0d1425)'
      return {
        '--dsw-alias-bg-base': { light: lightBase, dark: base },
        '--dsw-alias-bg-layer-1': { light: lightBase, dark: base },
        '--dsw-alias-bg-module-platform': { light: lightPanel, dark: darkPanel },
        '--dsw-specific-sidebar-fill': { light: lightPanel, dark: darkPanel },
        '--dsw-specific-input-major': { light: light[0], dark: dark[0] },
        '--dsw-weather-surface': { light: light[0], dark: dark[0] },
        '--dsw-weather-ink': { light: light[1], dark: dark[1] },
        '--dsw-weather-rim': { light: light[2], dark: dark[2] },
        '--dsw-weather-light-origin': { light: composerLights[scene], dark: composerLights[scene] },
      }
    }

    function previewReading(state) {
      return state.mode === 'off' ? undefined : previewWeather[state.preview]
    }

    function mountSky(ctx, store, media) {
      const root = document.createElement('div')
      root.id = 'dsh-weather-sky'
      root.setAttribute('aria-hidden', 'true')
      const sheet = document.createElement('style')
      sheet.id = 'dsh-weather-styles'
      sheet.textContent = styles
      document.head.append(sheet)
      let current, fading, fadeTimer, dropPalette, paletteKey
      let currentReading, currentMode, playback

      function removeFading() {
        clearTimeout(fadeTimer)
        fading?.remove()
        fading = undefined
      }

      function clear() {
        current?.particles?.pause()
        current = undefined
        removeFading()
        root.replaceChildren()
        root.remove()
        dropPalette?.()
        dropPalette = paletteKey = undefined
      }

      function update({ force = false } = {}) {
        const state = store.getSnapshot()
        const reading = previewReading(state) || store.activeReading()
        const visible = !document.hidden
        const animate = state.mode === 'animated' && !media.matches && visible
        root.dataset.motion = state.mode === 'animated' && !media.matches ? 'on' : 'off'
        root.dataset.mode = state.mode
        root.dataset.hidden = String(!visible)
        if (!reading || state.mode === 'off') {
          if (current) clear()
          return
        }
        if (!animate) removeFading()
        const [scene] = condition(reading.code, reading.day)
        const nextPalette = scene + ':' + reading.day
        if (nextPalette !== paletteKey) {
          const previous = dropPalette
          dropPalette = ctx.theme.overrideTokens(name, palette(scene, reading.day))
          previous?.()
          paletteKey = nextPalette
        }
        if (!root.isConnected) document.body.append(root)
        if (current?.scene !== scene) {
          removeFading()
          if (current) {
            current.particles?.pause()
            fading = current.element
            if (animate) {
              fading.classList.remove('is-current')
              fadeTimer = setTimeout(removeFading, 570)
            } else removeFading()
          }
          const element = document.createElement('div')
          element.className = 'dsh-weather-scene'
          element.dataset.scene = scene
          element.style.background = scenes[scene][0]
          if (scene === 'fog') {
            for (let layer = 0; layer < 2; layer++) {
              const band = document.createElement('div')
              band.className = 'dsh-weather-fog'
              element.append(band)
            }
          }
          root.append(element)
          current = { element, scene, particles: ['rain', 'snow', 'night'].includes(scene)
            ? createParticles(element, scene, reading) : undefined }
          currentReading = undefined
          // Commit the initial opacity before entering, including on a first paint.
          if (fading) element.getBoundingClientRect()
          element.classList.add('is-current')
        }
        if (!visible) current.particles?.pause()
        else if (force || currentReading !== reading || currentMode !== state.mode || playback !== animate) {
          current.particles?.render(reading, animate)
          currentReading = reading
          currentMode = state.mode
        }
        playback = animate
      }

      const unsubscribe = store.subscribe(update)
      const visibility = () => update({ force: true })
      const resize = () => { if (!document.hidden) update({ force: true }) }
      const motionChange = () => store.setReduced(media.matches)
      document.addEventListener('visibilitychange', visibility)
      window.addEventListener('resize', resize)
      media.addEventListener('change', motionChange)
      update()
      return () => {
        unsubscribe()
        document.removeEventListener('visibilitychange', visibility)
        window.removeEventListener('resize', resize)
        media.removeEventListener('change', motionChange)
        clear()
        sheet.remove()
      }
    }

    function indicatorComponent(store) {
      return function WeatherIndicator({ t, placement = 'conversation' }) {
        const state = useSyncExternalStore(store.subscribe, store.getSnapshot)
        const preview = previewReading(state)
        const reading = preview || store.activeReading()
        if (!reading) return null

        const [scene, label] = condition(reading.code, reading.day)
        const temperature = preview ? '' : reading.temperature + ' °C'
        const source = reading.source === 'auto' ? t('location') : state.city?.label
        const cached = !preview && (['failed', 'saved'].includes(state.weatherStatus) ||
          (state.locationIssue && reading.source === 'auto'))
        return h('span', {
          className: 'dsh-weather-indicator dsh-weather-indicator--' + placement, role: 'status',
          title: preview ? t('preview') : [source, t(label), temperature].filter(Boolean).join(' · '),
        },
        h('span', { 'aria-hidden': 'true' }, weatherIcons[scene]),
        h('strong', null, t(label)),
        temperature && h('span', { className: 'dsh-weather-temperature' }, temperature),
        (preview || cached) && h('small', null, t(preview ? 'previewTag' : 'cacheTag')))
      }
    }

    function settingComponent(store, WeatherIndicator) {
      return function WeatherSetting({ t }) {
        const state = useSyncExternalStore(store.subscribe, store.getSnapshot)
        const title = useId()
        const reading = store.activeReading()
        const location = reading?.source === 'auto' || (state.auto && !reading)
          ? t('location') : state.city?.label
        const busy = ['locating', 'loading'].includes(state.weatherStatus)
        const ready = state.storageStatus !== 'storageLoading'
        const hasLocation = state.auto || state.city
        const language = t('title') === messages.zh.title ? 'zh' : 'en'
        const row = { className: 'dsh-weather-row' }
        const meta = { className: 'dsh-weather-meta' }
        const weather = reading && t(condition(reading.code, reading.day)[1])
        const temperature = reading && new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(reading.temperature)
        const updated = reading && new Date(reading.updated)
        const weatherStatus = state.weatherStatus && t(state.weatherStatus)
        const showCacheNote = reading && (state.weatherStatus === 'failed' || (state.locationIssue && reading.source === 'auto'))
        return h('section', { className: 'dsh-weather-setting', 'aria-labelledby': title },
          h('div', row,
            h('h3', { id: title }, t('title')),
            previewReading(state) && h(WeatherIndicator, { t, placement: 'settings' }),
          ),
          h('div', row,
            h('label', null, h('input', { type: 'checkbox', checked: state.auto, disabled: !ready,
              onChange: (event) => store.setAuto(event.currentTarget.checked) }), ' ', t('auto')),
            h('button', { type: 'button', disabled: !ready || !hasLocation || busy, onClick: store.refresh }, t('refresh')),
          ),
          h('div', { role: 'status', 'aria-live': 'polite' },
            location && h('p', null, [location, weather, reading && temperature + ' °C'].filter(Boolean).join(' · ')),
            updated && h('p', meta, t('updated'), ' ', h('time', { dateTime: updated.toISOString() },
              new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(updated))),
            state.locationIssue && h('p', meta, t(state.locationIssue)),
            (weatherStatus || showCacheNote) && h('p', meta, [weatherStatus, showCacheNote && t('cached')].filter(Boolean).join(' ')),
            !hasLocation && ready && h('p', meta, t('choose')),
            state.storageStatus && h('p', meta, t(state.storageStatus)),
          ),
          h('details', {
            open: state.manualOpen,
            onToggle: (event) => store.setManualOpen(event.currentTarget.open),
          },
          h('summary', null, t('manual')),
          h('form', { ...row, onSubmit: (event) => { event.preventDefault(); void store.search(language) } },
            h('input', { type: 'search', value: state.query, maxLength: 100, disabled: !ready,
              'aria-label': t('city'), placeholder: t('placeholder'), onChange: (event) => store.setQuery(event.currentTarget.value) }),
            h('button', { type: 'submit', disabled: !ready || state.searchStatus === 'searching' }, t('search'))),
          state.searchStatus && h('p', { ...meta, role: 'status' }, t(state.searchStatus)),
          state.results.length > 0 && h('ul', null, state.results.map((city) => h('li', { key: city.id },
            h('button', { type: 'button', onClick: () => store.selectCity(city) }, city.label)))),
          ),
          h('div', row,
            h('label', row, t('mode'), h('select', { value: state.mode, disabled: !ready,
              onChange: (event) => store.setMode(event.currentTarget.value) },
            modes.map((mode) => h('option', { key: mode, value: mode }, t(mode))))),
            h('label', row, t('preview'), h('select', { value: state.preview, disabled: state.mode === 'off',
              onChange: (event) => store.setPreview(event.currentTarget.value) },
            h('option', { value: '' }, t('live')),
            Object.keys(previewWeather).map((scene) => h('option', { key: scene, value: scene }, t(scene))))),
          ),
          state.reduced && state.mode === 'animated' && h('p', meta, t('reduced')),
          h('p', meta, t('source'), ' · ', h('a', {
            href: 'https://open-meteo.com/', target: '_blank', rel: 'noreferrer',
          }, 'Open-Meteo'), '　', t('locations'), ' · ', h('a', {
            href: 'https://www.geonames.org/', target: '_blank', rel: 'noreferrer',
          }, 'GeoNames')),
        )
      }
    }

    function apply(ctx) {
      if (typeof document === 'undefined') return
      const media = window.matchMedia('(prefers-reduced-motion: reduce)')
      const store = createStore(ctx, media.matches)
      ctx.effect(() => ctx.locale.register(name, messages), 'weather translations')
      ctx.effect(() => {
        const unmount = mountSky(ctx, store, media)
        void store.start()
        return () => {
          unmount()
          store.dispose()
        }
      }, 'weather theme lifecycle')
      const indicator = indicatorComponent(store)
      ctx.slots.inject(settingsSlot, () => ctx.slots.register({
        name: settingsSlot, id: 'weather-theme', order: 13, locale: name,
      }, settingComponent(store, indicator)))
      for (const slot of weatherSlots) {
        ctx.slots.inject(slot, () => ctx.slots.register({
          name: slot, id: 'weather-status', order: 20, locale: name,
        }, indicator))
      }
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay', id: 'weather-status', locale: name,
      }, (props) => h(indicator, { ...props, placement: 'shell' })))
    }

    return { name, inject, apply }
  },
})
