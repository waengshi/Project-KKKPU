import { Link } from 'react-router-dom'
import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { useLang } from '../i18n/LangContext'
import { useData } from '../lib/DataContext'
import { useReveal } from '../lib/useReveal'
import { ChevIcon } from '../components/Icons'

gsap.registerPlugin(useGSAP)

/** Схематичная иллюстрация: Иртыш, кварталы и метки возможностей (не карта, просто образ) */
function HeroArt() {
  const ref = useRef<SVGSVGElement>(null)
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.hp', { y: -40, autoAlpha: 0, duration: 0.7, ease: 'bounce.out', stagger: 0.12, delay: 0.2 })
      gsap.from('.river', { strokeDashoffset: 900, duration: 1.6, ease: 'power2.out' })
      gsap.to('.pulse', { scale: 1.8, autoAlpha: 0, transformOrigin: '50% 50%', duration: 1.8, repeat: -1, ease: 'power1.out', stagger: 0.6 })
    })
    return () => mm.revert()
  }, { scope: ref })

  const pins = [
    { x: 120, y: 150, c: '#35E0F2' }, { x: 250, y: 110, c: '#FF5CAD' }, { x: 300, y: 230, c: '#FFC247' },
    { x: 170, y: 270, c: '#7CE8A6' }, { x: 330, y: 140, c: '#B9A8FF' },
  ]
  return (
    <svg ref={ref} viewBox="0 0 420 380" role="img" aria-label="Схема города с отмеченными местами">
      <defs>
        <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M28 0H0V28" fill="none" stroke="#2b2566" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="420" height="380" fill="url(#grid)" />
      <path className="river" d="M-10 300 C 80 260, 120 330, 210 290 S 330 200, 430 230" stroke="#35E0F2" strokeOpacity=".35" strokeWidth="26" fill="none" strokeLinecap="round" strokeDasharray="900" />
      {[[60, 60, 90, 50], [170, 40, 60, 40], [280, 50, 80, 50], [40, 150, 50, 70], [210, 170, 70, 40], [330, 300, 70, 50], [90, 330, 60, 30]].map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="8" fill="#1E1A42" stroke="#3A3470" />
      ))}
      {pins.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <circle className="pulse" r="14" fill={p.c} opacity=".35" />
          <g className="hp">
            <path d="M0 0 C -12 -14, -12 -30, 0 -34 C 12 -30, 12 -14, 0 0 Z" fill={p.c} stroke="#fff" strokeWidth="2.5" />
            <circle cy="-21" r="4.5" fill="#13102B" />
          </g>
        </g>
      ))}
    </svg>
  )
}

export default function Home() {
  const { t, L } = useLang()
  const { data } = useData()
  const scope = useReveal<HTMLDivElement>()

  const steps = [
    { n: 1, c: 'var(--cyan)', title: t('how1t'), d: t('how1d') },
    { n: 2, c: 'var(--pink)', title: t('how2t'), d: t('how2d') },
    { n: 3, c: 'var(--amber)', title: t('how3t'), d: t('how3d') },
  ]

  return (
    <div className="wrap" ref={scope}>
      <section className="hero">
        <div>
          <div className="kicker" data-reveal>{t('heroKicker')}</div>
          <h1 className="h1" style={{ marginTop: 12 }} data-reveal dangerouslySetInnerHTML={{ __html: t('heroTitle') }} />
          <p className="sub" data-reveal>{t('heroSub')}</p>
          <div className="hero-ctas" data-reveal>
            <Link className="btn" to="/test">{t('heroCta')}</Link>
            <Link className="btn ghost" to="/map">{t('heroMap')}</Link>
          </div>
          <div className="stats" data-reveal>
            <div className="stat"><b>{data.organizations.length}</b><span>{t('statOrgs')}</span></div>
            <div className="stat"><b>{data.paths.length}</b><span>{t('statPaths')}</span></div>
            <div className="stat"><b>2</b><span>{t('statLangs')}</span></div>
          </div>
        </div>
        <div className="hero-art"><HeroArt /></div>
      </section>

      <section className="section">
        <h2 className="h2" data-reveal>{t('howTitle')}</h2>
        <div className="steps">
          {steps.map((s) => (
            <div className="step" key={s.n} data-reveal>
              <div className="num" style={{ background: s.c }}>{s.n}</div>
              <div><div className="h3">{s.title}</div><p className="note" style={{ marginTop: 6 }}>{s.d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="h2" data-reveal>{t('pathsTitle')}</h2>
        <p className="sub" data-reveal>{t('pathsSub')}</p>
        <div className="grid" style={{ marginTop: 18 }}>
          {data.paths.map((p) => (
            <Link key={p.id} to={`/paths/${p.id}`} className="card-link" data-reveal>
              <div className="card" style={{ borderTop: `4px solid ${p.color}` }}>
                <div className="dhead"><span className="dname">{L(p.name)}</span><ChevIcon /></div>
                <p className="dtext">{L(p.summary)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="card" data-reveal>
          <h2 className="h3">{t('honestTitle')}</h2>
          <p className="note">{t('honestText')}</p>
          <div className="row" style={{ marginTop: 14 }}>
            <Link className="btn small ghost" to="/sources">{t('navSources')}</Link>
            <Link className="btn small ghost" to="/organizations">{t('navList')}</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
