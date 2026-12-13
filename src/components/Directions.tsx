import { useLang } from '../i18n/LangContext'
import { routeLinks, searchLinks, type Mode, type Point } from '../lib/directions'

/** Кнопки «Как добраться»: открывают маршрут в 2GIS, Google Maps или Яндекс Картах */
export function Directions({ points, address, mode = 'transit', title }: { points?: Point[]; address?: string; mode?: Mode; title?: string }) {
  const { L } = useLang()
  const links = points?.length ? routeLinks(points, mode) : address ? searchLinks(address) : []
  if (!links.length) return null
  return (
    <div className="go">
      <div className="go-title">{title ?? L({ ru: 'Как добраться', kk: 'Қалай жетуге болады' })}</div>
      <div className="go-row">
        {links.map((l) => (
          <a key={l.id} className={'go-btn go-' + l.id} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
        ))}
      </div>
      <p className="go-note">
        {points?.length
          ? L({ ru: mode === 'walk' ? 'Откроется маршрут по всем точкам. В приложении карт выбери «пешком» — оно покажет время в пути.' : 'Маршрут от того места, где ты сейчас, — на автобусе или пешком — построит приложение карт. Мы твоё местоположение не видим.', kk: mode === 'walk' ? 'Барлық нүктелер бойынша маршрут ашылады. Карта қосымшасында «жаяу» таңда — ол жол уақытын көрсетеді.' : 'Қазір тұрған жеріңнен маршрутты — автобуспен немесе жаяу — карта қосымшасы құрады. Біз орналасқан жеріңді көрмейміз.' })
          : L({ ru: 'Откроется поиск по адресу. Проверь, что карта нашла нужное здание, и нажми «Маршрут».', kk: 'Мекенжай бойынша іздеу ашылады. Картаның дұрыс ғимаратты тапқанын тексеріп, «Маршрут» батырмасын бас.' })}
      </p>
    </div>
  )
}
