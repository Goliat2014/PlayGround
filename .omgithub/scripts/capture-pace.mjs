// Runs inside the page before its scripts. After a slow animation frame, the next one waits
// twice as long as the frame took (at most 3 s), so the page can load and be captured.
export function paceFrames() {
  const request = window.requestAnimationFrame.bind(window), cancel = window.cancelAnimationFrame.bind(window)
  const pending = new Map()
  let count = 0, gap = 0
  window.requestAnimationFrame = callback => {
    const id = ++count
    const draw = () => pending.set(id, { frame: request(time => {
      pending.delete(id)
      const started = performance.now()
      setTimeout(() => { const took = performance.now() - started; gap = took > 100 ? Math.min(3000, took * 2) : 0 }, 0)
      callback(time)
    }) })
    if (gap) pending.set(id, { timer: setTimeout(draw, gap) })
    else draw()
    return id
  }
  window.cancelAnimationFrame = id => {
    const entry = pending.get(id)
    if (!entry) return
    clearTimeout(entry.timer)
    if (entry.frame) cancel(entry.frame)
    pending.delete(id)
  }
}
