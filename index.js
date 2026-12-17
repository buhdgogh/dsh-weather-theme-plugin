import Schema from '@deepseek-ai/schemastery'

export const name = 'dsh-weather-theme-plugin'

// Desktop opens the renderer on a new loopback origin after a restart.
export const Config = Schema.object({
  desktopState: Schema.string().max(4096).volatile(),
})

export function apply(ctx) {
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })
}
