// 选择避开宿主控件的最大可用矩形，布局和点击使用同一套边界。
export function safeBox(width, height, snapshot, scene) {
  const safe = snapshot?.safeArea
  if (!safe) {
    return {
      left: width * (scene === 'detail' ? 0.115 : 0.2),
      top: height * 0.15,
      right: width * (scene === 'detail' ? 0.885 : 0.8),
      bottom: height * 0.75,
    }
  }
  const area = {
    left: Math.max(0, safe.left),
    top: Math.max(0, safe.top),
    right: Math.min(width, safe.right),
    bottom: Math.min(height, safe.bottom),
  }
  let candidates = [area]
  for (const avoid of snapshot.avoidAreas || []) {
    candidates = candidates.flatMap((box) => {
      const left = Math.max(box.left, avoid.left)
      const right = Math.min(box.right, avoid.right)
      const top = Math.max(box.top, avoid.top)
      const bottom = Math.min(box.bottom, avoid.bottom)
      if (left >= right || top >= bottom) return [box]
      return [
        { ...box, right: left },
        { ...box, left: right },
        { ...box, bottom: top },
        { ...box, top: bottom },
      ].filter((rect) => rect.right > rect.left && rect.bottom > rect.top)
    })
  }
  // Use the device axis for the entire composition, including its hit boxes.
  // If an overlay covers the axis, fall back to the largest unobstructed rect.
  const cx = width / 2
  function centered(r) {
    const half = Math.min(cx - r.left, r.right - cx)
    return { ...r, left: cx - half, right: cx + half }
  }
  const size = ({ left, top, right, bottom }) => (right - left) * (bottom - top)
  const largest = (list) => list.sort((a, b) => size(b) - size(a))[0]
  const best = largest(candidates)
  if (!best) return { left: cx, right: cx, top: 0, bottom: 0 }
  const center = largest(candidates.map(centered))
  return size(center) >= 0.55 * size(best) ? center : best
}
