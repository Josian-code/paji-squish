export const bitColors = [
  [1, 0.238, 0.023],
  [1, 0.69, 0.105],
  [0.08, 0.78, 0.92],
  [1, 0.93, 0.78],
  [0.82, 0.02, 0.113],
  [0.21, 0.24, 0.55],
  [0.3, 0.115, 0.06],
  [0.26, 0.55, 0.1],
  [1, 0.69, 0.04],
]
export function thumbnail(c, atlas, k, x, y, side) {
  const size = atlas.width / 3
  c.drawImage(
    atlas,
    (k % 3) * size,
    Math.floor(k / 3) * size,
    size,
    size,
    x - side / 2,
    y - side / 2,
    side,
    side,
  )
}
