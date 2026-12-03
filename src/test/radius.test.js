import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  RADIUS_SCALE,
  CONTROL_DEFAULT_RADIUS,
  getConcentricRadius,
  getConcentricOuterStyle,
  getConcentricInnerStyle,
} from '../utils/radius.js'

describe('concentric radius utility (Option B)', () => {
  it('matches the Phase 10 specification table for outer=12, border=1', () => {
    assert.equal(getConcentricRadius({ outer: 12, border: 1, padding: 2 }), 9)
    assert.equal(getConcentricRadius({ outer: 12, border: 1, padding: 5 }), 6)
    assert.equal(getConcentricRadius({ outer: 12, border: 1, padding: 7 }), 6)
    assert.equal(getConcentricRadius({ outer: 12, border: 1, padding: 11 }), 6)
    assert.equal(getConcentricRadius({ outer: 12, border: 1, padding: 23 }), 6)
  })

  it('preserves defaultRadius for visually detached controls when padding >= outer - border', () => {
    assert.equal(
      getConcentricRadius({ outer: 16, border: 1, padding: 24, defaultRadius: 8 }),
      8
    )
    assert.equal(
      getConcentricRadius({ outer: 24, border: 1, padding: 24, defaultRadius: 8 }),
      8
    )
    // Exact boundary: padding === outer - border (15 === 16 - 1) -> detached
    assert.equal(
      getConcentricRadius({ outer: 16, border: 1, padding: 15, defaultRadius: CONTROL_DEFAULT_RADIUS }),
      CONTROL_DEFAULT_RADIUS
    )
  })

  it('applies concentric math when corner-coupled even if defaultRadius is provided', () => {
    // padding = 4 < 16 - 1 (15) -> corner-coupled: max(16 - 1 - 4, 8) = 11
    assert.equal(
      getConcentricRadius({ outer: 16, border: 1, padding: 4, defaultRadius: 8 }),
      11
    )
    // padding = 10 < 16 - 1 (15) -> max(16 - 1 - 10, 8) = max(5, 8) = 8
    assert.equal(
      getConcentricRadius({ outer: 16, border: 1, padding: 10, defaultRadius: 4 }),
      8
    )
  })

  it('clamps structural nested containers (no defaultRadius) to outer / 2 on large padding', () => {
    assert.equal(getConcentricRadius({ outer: 16, border: 1, padding: 24 }), 8)
    assert.equal(getConcentricRadius({ outer: 20, border: 2, padding: 30 }), 10)
  })

  it('handles varied border widths and invalid/negative values safely', () => {
    assert.equal(getConcentricRadius({ outer: 16, border: 0, padding: 4 }), 12)
    assert.equal(getConcentricRadius({ outer: 16, border: 2, padding: 4 }), 10)
    assert.equal(getConcentricRadius({ outer: 16, border: 3, padding: 4 }), 9)
    assert.equal(getConcentricRadius({ outer: -10, border: -2, padding: -5 }), 0)
    assert.equal(getConcentricRadius({ outer: 0, border: 1, padding: 4 }), 0)
    assert.equal(RADIUS_SCALE.md, 8)
  })

  it('generates consistent inline CSS custom property & style objects', () => {
    assert.deepEqual(getConcentricOuterStyle({ outer: 12, border: 1, padding: 4 }), {
      '--concentric-outer-r': '12px',
      '--concentric-border': '1px',
      '--concentric-pad': '4px',
      borderRadius: '12px',
    })
    assert.deepEqual(getConcentricInnerStyle({ outer: 12, border: 1, padding: 2 }), {
      borderRadius: '9px',
    })
    assert.deepEqual(
      getConcentricInnerStyle({ outer: 24, border: 1, padding: 24, defaultRadius: 8 }),
      { borderRadius: '8px' }
    )
  })
})
