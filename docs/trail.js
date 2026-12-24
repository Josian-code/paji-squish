// Press records contain only local surface coordinates. Two base36 digits
// per axis retain sub-pixel precision without putting player data in the URL.
export function encodeTrail(points) {
  return points
    .slice(0, 16)
    .map((pair) =>
      pair
        .map((v) =>
          Math.round((v + 0.5) * 1000)
            .toString(36)
            .padStart(2, '0'),
        )
        .join(''),
    )
    .join('')
}
export function decodeTrail(code, count) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 16 ||
    typeof code !== 'string' ||
    code.length !== count * 4 ||
    !/^[0-9a-z]+$/.test(code)
  )
    return null
  const coords = []
  for (let i = 0; i < code.length; i += 4) {
    const x = parseInt(code.slice(i, i + 2), 36),
      y = parseInt(code.slice(i + 2, i + 4), 36)
    if (x > 1000 || y > 1000) return null
    coords.push([x / 1000 - 0.5, y / 1000 - 0.5])
  }
  return coords
}
