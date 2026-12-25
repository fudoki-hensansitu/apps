import * as React from 'react'

const DRAG_FROM = 6
const HELD_MS = 80
const GLIDE_MS = 320

export function useFlowDrag(ref: React.RefObject<HTMLUListElement | null>, count: number) {
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    const flow = () => el.getAnimations()[0]
    const [first, second] = el.children
    if (!first || !second) return
    const step = () => second.getBoundingClientRect().left - first.getBoundingClientRect().left
    const seek = (time: number) => {
      const a = flow()
      const loop = Number(a?.effect?.getTiming().duration)
      if (a && loop > 0) a.currentTime = ((time % loop) + loop) % loop
    }
    const msPerPx = () => Number(flow()?.effect?.getTiming().duration) / (step() * count)
    const shift = (px: number) => seek(Number(flow()?.currentTime ?? 0) + px * msPerPx())
    const go = () => void (still.matches || flow()?.play())
    let from: number | null = null
    let pressed = 0
    let dragged = false
    let speed = 0
    let at = 0
    let frame = 0
    const glide = (now: number) => {
      const dt = Math.min(now - at, 40)
      at = now
      shift(speed * dt)
      speed *= Math.exp(-dt / GLIDE_MS)
      if (Math.abs(speed) > 0.04) frame = requestAnimationFrame(glide)
      else go()
    }
    const down = (e: PointerEvent) => {
      if (e.button) return
      cancelAnimationFrame(frame)
      flow()?.pause()
      from = pressed = e.clientX
      dragged = false
      speed = 0
      at = e.timeStamp
    }
    const move = (e: PointerEvent) => {
      if (from === null) return
      if (!dragged && Math.abs(e.clientX - pressed) <= DRAG_FROM) return
      dragged = true
      const px = from - e.clientX
      const dt = e.timeStamp - at
      if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId)
      shift(px)
      from = e.clientX
      at = e.timeStamp
      if (dt) speed = 0.7 * speed + (0.3 * px) / dt
    }
    const up = (e: PointerEvent) => {
      if (from === null) return
      from = null
      if (!dragged || e.timeStamp - at > HELD_MS) speed = 0
      at = performance.now()
      frame = requestAnimationFrame(glide)
    }
    const click = (e: MouseEvent) => {
      if (!dragged) return
      dragged = false
      if (!e.detail) return
      e.preventDefault()
      e.stopPropagation()
    }
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      shift(e.deltaX)
    }
    const focus = (e: FocusEvent) => {
      const link = e.target as HTMLElement
      if (!link.matches(':focus-visible')) return
      cancelAnimationFrame(frame)
      flow()?.pause()
      seek(([...el.children].indexOf(link.closest('li')!) - count) * step() * msPerPx())
    }
    const blur = () => from === null && go()
    const stop = (e: Event) => e.preventDefault()
    const on = new AbortController()
    const { signal } = on
    el.addEventListener('pointerdown', down, { signal })
    el.addEventListener('pointermove', move, { signal })
    window.addEventListener('pointerup', up, { signal })
    window.addEventListener('pointercancel', up, { signal })
    el.addEventListener('click', click, { signal, capture: true })
    el.addEventListener('dragstart', stop, { signal })
    el.addEventListener('wheel', wheel, { signal, passive: false })
    el.addEventListener('focusin', focus, { signal })
    el.addEventListener('focusout', blur, { signal })
    return () => {
      on.abort()
      cancelAnimationFrame(frame)
    }
  }, [ref, count])
}
