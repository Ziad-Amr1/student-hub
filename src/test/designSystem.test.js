import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TEST_DIR = dirname(fileURLToPath(import.meta.url))
const SRC_DIR = resolve(TEST_DIR, '..')

function collectJsxJsFiles(dirPath) {
  const results = []
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const full = join(dirPath, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectJsxJsFiles(full))
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.jsx')) {
      results.push(full)
    }
  }
  return results
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
}

describe('design system guardrails (Stage 1)', () => {
  it('app.css defines dark variant, semantic dark theme tokens, concentric corners, and BiDi utilities', () => {
    const css = readFileSync(join(SRC_DIR, 'styles', 'app.css'), 'utf8')

    assert.match(css, /@custom-variant\s+dark\s+/, 'Expected @custom-variant dark in app.css')
    assert.match(css, /:root\[data-theme="dark"\]/, 'Expected :root[data-theme="dark"] selector')
    assert.match(css, /color-scheme:\s*dark;/, 'Expected color-scheme: dark for native widgets/scrollbars')

    const requiredTokens = [
      '--color-background:',
      '--color-foreground:',
      '--color-surface:',
      '--color-surface-muted:',
      '--color-card:',
      '--color-card-foreground:',
      '--color-popover:',
      '--color-popover-foreground:',
      '--color-sidebar:',
      '--color-sidebar-foreground:',
      '--color-sidebar-border:',
      '--color-sidebar-accent:',
      '--color-sidebar-accent-foreground:',
      '--color-sidebar-ring:',
      '--color-chart-1:',
      '--color-chart-2:',
      '--color-primary:',
      '--color-primary-foreground:',
      '--color-secondary:',
      '--color-muted-foreground:',
      '--color-border:',
      '--color-input:',
      '--color-destructive:',
      '--color-success:',
      '--color-warning:',
      '--color-info:',
      '--color-scrim:',
    ]
    const themeSection = css.split('@theme {')[1]?.split('@layer base')[0] ?? ''
    const darkSection = css.split(':root[data-theme="dark"]')[1] ?? ''
    for (const token of requiredTokens) {
      assert.ok(themeSection.includes(token), `Missing light @theme token ${token}`)
      assert.ok(darkSection.includes(token), `Missing dark theme token ${token}`)
    }

    assert.match(css, /:root\[data-font="arabic"\]/, 'Expected Arabic font token selector')
    assert.match(css, /:root\[data-font-size="lg"\]/, 'Expected font size scale selector')
    assert.match(css, /@utility\s+concentric-outer\b/, 'Expected @utility concentric-outer')
    assert.match(css, /@utility\s+concentric-inner\b/, 'Expected @utility concentric-inner')
    assert.match(css, /@utility\s+bidi-plaintext\b/, 'Expected @utility bidi-plaintext')
    assert.match(css, /@utility\s+bidi-isolate-ltr\b/, 'Expected @utility bidi-isolate-ltr')
  })

  it('ScrollToTop contains no temporary URL theme or direction preview overrides', () => {
    const scrollSrc = readFileSync(
      join(SRC_DIR, 'components', 'layout', 'ScrollToTop.jsx'),
      'utf8'
    )
    assert.ok(!scrollSrc.includes('dataset.theme'), 'URL theme preview must stay removed')
    assert.ok(!scrollSrc.includes('documentElement.dir'), 'URL dir preview must stay removed')
  })

  it('core layout, UI primitives, and card status constants avoid physical directional CSS classes', () => {
    const targetDirs = [
      join(SRC_DIR, 'components', 'layout'),
      join(SRC_DIR, 'components', 'ui'),
    ]
    const files = [
      ...targetDirs.flatMap(collectJsxJsFiles),
      join(SRC_DIR, 'constants', 'cardStatus.js'),
    ]

    // Excludes symmetric horizontal centering (`left-1/2`) while catching physical RTL hazards.
    const physicalPattern = /\b(border-l|border-r|text-left|text-right|pl-|pr-|ml-|mr-|-mr-|-ml-|left-[0-9]+(?!\/)|right-[0-9]+(?!\/)|left-auto|right-auto)\b/g

    for (const filePath of files) {
      const codeOnly = stripComments(readFileSync(filePath, 'utf8'))
      const matches = codeOnly.match(physicalPattern)
      assert.equal(
        matches,
        null,
        `Found physical directional Tailwind utility in ${filePath}: ${matches?.join(', ')}`
      )
    }
  })

  it('detached Button & Input primitives do not adopt concentric-inner (Option B)', () => {
    const buttonSrc = readFileSync(join(SRC_DIR, 'components', 'ui', 'Button.jsx'), 'utf8')
    const inputSrc = readFileSync(join(SRC_DIR, 'components', 'ui', 'Input.jsx'), 'utf8')
    const formStylesSrc = readFileSync(join(SRC_DIR, 'components', 'ui', 'formStyles.js'), 'utf8')

    assert.ok(!buttonSrc.includes('concentric-inner'), 'Button must keep its own rounded-md radius')
    assert.ok(!inputSrc.includes('concentric-inner'), 'Input must keep its own rounded-md radius')
    assert.ok(!formStylesSrc.includes('concentric-inner'), 'Shared form controls must keep rounded-md')
  })

  it('sticky action bar z-index sits between nav and dropdowns, uses logical positioning, and Settings removes the saved badge', () => {
    const css = readFileSync(join(SRC_DIR, 'styles', 'app.css'), 'utf8')
    const navMatch = css.match(/--z-nav:\s*(\d+);/)
    const actionMatch = css.match(/--z-action-bar:\s*(\d+);/)
    const dropdownMatch = css.match(/--z-dropdown:\s*(\d+);/)

    assert.ok(navMatch && actionMatch && dropdownMatch, 'Expected --z-nav, --z-action-bar, and --z-dropdown tokens')
    const zNav = Number(navMatch[1])
    const zAction = Number(actionMatch[1])
    const zDropdown = Number(dropdownMatch[1])
    assert.ok(zNav < zAction && zAction < zDropdown, `Expected z-nav (${zNav}) < z-action-bar (${zAction}) < z-dropdown (${zDropdown})`)

    const settingsSrc = readFileSync(join(SRC_DIR, 'pages', 'Settings.jsx'), 'utf8')
    assert.ok(!settingsSrc.includes('savedToast'), 'Permanent saved status badge must be removed from Settings.jsx')

    const barSrc = readFileSync(join(SRC_DIR, 'pages', 'settings', 'UnsavedChangesBar.jsx'), 'utf8')
    assert.ok(barSrc.includes('lg:start-(--active-sidebar-width)'), 'Sticky bar must align with logical sidebar start width')
    assert.ok(barSrc.includes('lg:end-0'), 'Sticky bar must align with logical end edge')
    assert.ok(barSrc.includes('safe-area-inset-bottom'), 'Sticky bar must respect mobile safe-area insets')
    assert.ok(barSrc.includes('z-(--z-action-bar)'), 'Sticky bar must use --z-action-bar stacking token')
    assert.ok(!/\b(left-|right-|inset-x-)/.test(barSrc), 'Sticky bar must not use physical horizontal classes')
  })
})
