/**
 * Concentric Rounded Corners & Spacing System (Option B)
 *
 * Corner-coupled & structural containers follow:
 *   R_inner = max(R_outer - B - P, R_outer / 2)
 *
 * Detached controls (e.g., Input, Button, SelectTrigger inside generous padding
 * where P >= R_outer - B) preserve their intrinsic defaultRadius instead of
 * inheriting an oversized pill radius.
 */

export const RADIUS_SCALE = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 20,
  full: 9999,
}

export const CONTROL_DEFAULT_RADIUS = RADIUS_SCALE.md

function toNonNegativeNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(0, n)
}

/**
 * Calculates the pixel radius for an inner element inside a rounded container.
 *
 * @param {object} options
 * @param {number} options.outer - Outer container radius in px
 * @param {number} [options.border=1] - Outer container border thickness in px
 * @param {number} [options.padding=0] - Padding between outer border and inner element in px
 * @param {number|null} [options.defaultRadius=null] - Intrinsic default radius for detached controls (Option B)
 * @returns {number} Computed border radius in px
 */
export function getConcentricRadius({
  outer,
  border = 1,
  padding = 0,
  defaultRadius = null,
}) {
  const safeOuter = toNonNegativeNumber(outer, 0)
  const safeBorder = toNonNegativeNumber(border, 1)
  const safePadding = toNonNegativeNumber(padding, 0)

  const coupledLimit = Math.max(0, safeOuter - safeBorder)

  if (
    defaultRadius !== null &&
    defaultRadius !== undefined &&
    safePadding >= coupledLimit
  ) {
    return toNonNegativeNumber(defaultRadius, 0)
  }

  return Math.max(safeOuter - safeBorder - safePadding, safeOuter / 2)
}

/**
 * Generates inline CSS custom properties & borderRadius for a concentric outer container.
 */
export function getConcentricOuterStyle({ outer, border = 1, padding = 0 }) {
  const safeOuter = toNonNegativeNumber(outer, 0)
  const safeBorder = toNonNegativeNumber(border, 1)
  const safePadding = toNonNegativeNumber(padding, 0)

  return {
    '--concentric-outer-r': `${safeOuter}px`,
    '--concentric-border': `${safeBorder}px`,
    '--concentric-pad': `${safePadding}px`,
    borderRadius: `${safeOuter}px`,
  }
}

/**
 * Generates an inline borderRadius style object matching Option B rules.
 */
export function getConcentricInnerStyle({
  outer,
  border = 1,
  padding = 0,
  defaultRadius = null,
}) {
  const radius = getConcentricRadius({ outer, border, padding, defaultRadius })
  return {
    borderRadius: `${radius}px`,
  }
}
