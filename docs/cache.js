// Keep one pending promise per figure. A failed request is never cached.
export function figureCache(load, release, limit = 6) {
  const jobs = new Map(),
    live = new Set()
  function has(id) {
    if (!live.delete(id)) return false
    live.add(id)
    return true
  }
  function get(id) {
    if (has(id)) return Promise.resolve()
    if (jobs.has(id)) return jobs.get(id)
    const job = Promise.resolve()
      .then(() => load(id))
      .then(() => {
        live.add(id)
      })
      .finally(() => jobs.delete(id))
    jobs.set(id, job)
    return job
  }
  function trim(keep) {
    for (const id of live) {
      if (live.size <= limit) break
      if (keep.includes(id)) continue
      live.delete(id)
      release(id)
    }
  }
  return { has, get, trim }
}
