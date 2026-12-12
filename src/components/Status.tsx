import { useLang } from '../i18n/LangContext'
import type { Verification } from '../lib/types'

/** Метка достоверности записи с подсказкой, что она значит */
export function StatusBadge({ status }: { status: Verification }) {
  const { t } = useLang()
  return (
    <span className={'status ' + status} title={t(`st_${status}_d`)}>
      {t(`st_${status}`)}
    </span>
  )
}
