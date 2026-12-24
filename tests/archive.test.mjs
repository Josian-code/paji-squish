import test from 'node:test'
import assert from 'node:assert/strict'
import { createArchive } from '../docs/archive.js'

test('A quick page exit persists the last setting without waiting for the next timer', async () => {
  const writes = []
  const sdk = {
    async loadArchive() {
      return { ok: true, exist: false }
    },
    async saveArchive(archive) {
      writes.push(JSON.parse(archive))
      return { ok: true }
    },
  }
  const data = createArchive(sdk, () => {}, 0)
  await data.read()
  data.data.wrapped = true
  data.write()
  await data.flush()
  assert.equal(writes.length, 1)
  assert.equal(writes[0].wrapped, true)
  data.dispose()
})

test('Unavailable local storage stops automatic retry and retains the current game', async (t) => {
  const warning = t.mock.method(console, 'warn', () => {})
  let attempts = 0
  const data = createArchive(
    {
      async loadArchive() {
        return { ok: true, exist: false }
      },
      async saveArchive() {
        attempts++
        return { ok: false }
      },
    },
    () => {},
    0,
  )
  await data.read()
  data.data.muted = true
  data.write()
  await data.flush()
  await new Promise((resolve) => setTimeout(resolve, 12))
  assert.equal(attempts, 1)
  assert.equal(warning.mock.callCount(), 1)
  assert.equal(data.data.muted, true)
  assert.match(data.note, /暂存/)
  data.dispose()
})
