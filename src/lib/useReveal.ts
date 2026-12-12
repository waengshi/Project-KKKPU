import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

/**
 * Мягкое появление элементов с атрибутом data-reveal внутри контейнера.
 * - Заголовки не прячем: текст страницы виден сразу.
 * - При prefers-reduced-motion анимация не запускается.
 * - Страховка: если анимация не успела (фоновая вкладка, слабое устройство), через 1,2 с всё показывается.
 */
export function useReveal<T extends HTMLElement>(deps: unknown[] = []) {
  const scope = useRef<T>(null)
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const items = gsap.utils.toArray<HTMLElement>('[data-reveal]:not(h1):not(h2)', scope.current)
      if (!items.length) return
      const tween = gsap.from(items, { y: 16, autoAlpha: 0, duration: 0.45, ease: 'power2.out', stagger: 0.05, clearProps: 'all' })
      const safety = window.setTimeout(() => { if (tween.progress() < 1) tween.progress(1) }, 1200)
      return () => window.clearTimeout(safety)
    })
    return () => mm.revert()
  }, { scope, dependencies: deps })
  return scope
}
