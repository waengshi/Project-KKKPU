// Всё, что в Android-приложении работает иначе, чем в браузере
import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export const IS_APP = Capacitor.isNativePlatform()

/** Адрес для ссылок, которыми делятся: внутри приложения location.origin = https://localhost */
export const SITE_ORIGIN = IS_APP ? 'https://youthera-semey.onrender.com' : location.origin

/** WebView не умеет скачивать файлы, поэтому сохраняем во временную папку и открываем «Поделиться» */
export async function shareFileNative(file: File, title: string) {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
  const { uri } = await Filesystem.writeFile({ path: file.name, data, directory: Directory.Cache })
  try {
    await Share.share({ title, files: [uri] })
  } catch (e) {
    if (!/cancel/i.test((e as Error).message)) throw e // закрыть окно «Поделиться» не ошибка
  }
}

export async function shareLink(url: string) {
  try { await Share.share({ url }) } catch { /* отмена */ }
}
