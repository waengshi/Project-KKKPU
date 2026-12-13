/*
 * Страховка от «белого экрана».
 * Обычный скрипт без модулей и без нового синтаксиса: он выполняется даже там, где основной код
 * не смог загрузиться или запуститься (обрыв сети, старый встроенный браузер Android, ошибка).
 * Пока приложение не сообщило «я запустилось» (window.__youtheraReady), он следит за загрузкой и,
 * если что-то пошло не так, показывает понятный экран с кнопками вместо пустой страницы.
 * Уже запущенное приложение этот скрипт не трогает.
 */
(function () {
  var ready = false
  var shown = false
  var root = document.getElementById('root')
  var lang = 'ru'
  try { if (localStorage.getItem('youthera:lang') === 'kk') lang = 'kk' } catch (e) { /* нет хранилища */ }

  var TEXT = {
    ru: {
      net: ['Сайт не загрузился', 'Похоже, оборвался интернет. Проверь подключение и нажми «Обновить».'],
      old: ['Браузер телефона устарел', 'Обнови «Android System WebView» и Chrome в Google Play, затем нажми «Обновить». Или открой сайт в Chrome.'],
      slow: ['Загружается дольше обычного', 'Медленный интернет. Подожди ещё немного или нажми «Обновить». В лёгкой версии сайт загрузится быстрее.'],
      reload: 'Обновить', lite: 'Открыть лёгкую версию'
    },
    kk: {
      net: ['Сайт жүктелмеді', 'Интернет үзілген сияқты. Қосылымды тексеріп, «Жаңарту» батырмасын бас.'],
      old: ['Телефон браузері ескірген', 'Google Play-ден «Android System WebView» мен Chrome-ды жаңартып, «Жаңарту» бас. Немесе сайтты Chrome-да аш.'],
      slow: ['Әдеттегіден ұзақ жүктелуде', 'Интернет баяу. Сәл күте тұр немесе «Жаңарту» бас. Жеңіл нұсқада сайт тезірек жүктеледі.'],
      reload: 'Жаңарту', lite: 'Жеңіл нұсқаны ашу'
    }
  }

  /* Приложение уже нарисовало себя — сообщение не нужно и опасно (не трогаем чужую разметку) */
  function appMounted() {
    return ready || !root || !root.querySelector('.boot-head, .boot-msg')
  }

  /* Одна автоматическая перезагрузка за 30 секунд: чаще — значит, проблема не временная */
  function reloadOnce() {
    try {
      var last = Number(sessionStorage.getItem('youthera:boot-reload') || 0)
      if (Date.now() - last < 30000) return false
      sessionStorage.setItem('youthera:boot-reload', String(Date.now()))
    } catch (e) { return false }
    location.reload()
    return true
  }

  function show(kind) {
    if (appMounted() || (shown && kind === 'slow')) return
    shown = true
    var t = TEXT[lang]
    var box = document.createElement('div')
    box.className = 'boot-msg'
    box.setAttribute('role', 'alert')
    box.style.cssText = 'max-width:560px;margin:0 auto;padding:40px 20px;font:16px/1.5 system-ui,sans-serif;color:#1b2430'
    box.innerHTML = '<h1 style="font:600 24px/1.25 Georgia,serif;margin:0 0 10px"></h1><p style="margin:0 0 20px;color:#4b5664"></p>'
    box.querySelector('h1').textContent = t[kind][0]
    box.querySelector('p').textContent = t[kind][1]
    var again = document.createElement('button')
    again.type = 'button'
    again.textContent = t.reload
    again.style.cssText = 'min-height:48px;padding:0 22px;border:0;border-radius:12px;background:#1f6e9c;color:#fff;font:600 16px system-ui,sans-serif;margin:0 10px 10px 0'
    again.onclick = function () { location.reload() }
    var lite = document.createElement('a')
    lite.href = '/?lite=1'
    lite.textContent = t.lite
    lite.style.cssText = 'display:inline-flex;align-items:center;min-height:48px;padding:0 18px;border:1.5px solid #1b2430;border-radius:12px;color:#1b2430;text-decoration:none;font:600 16px system-ui,sans-serif'
    box.appendChild(again)
    box.appendChild(lite)
    var old = root.querySelector('.boot-msg')
    if (old) root.removeChild(old)
    var body = root.querySelector('.boot-body')
    if (body) body.style.display = 'none'
    root.appendChild(box)
  }

  window.__youtheraReady = function () {
    ready = true
    clearTimeout(slowTimer)
    try { sessionStorage.removeItem('youthera:boot-reload') } catch (e) { /* не критично */ }
  }

  // Не загрузился файл скрипта (обрыв сети, устаревшая ссылка после обновления сайта)
  window.addEventListener('error', function (e) {
    if (appMounted()) return
    var el = e.target
    if (el && el.tagName === 'SCRIPT') {
      if (!reloadOnce()) show('net')
      return
    }
    // Ошибка до запуска приложения: чаще всего старый движок не понимает современный код
    if (e.error || e.message) show('old')
  }, true)

  window.addEventListener('unhandledrejection', function () {
    if (!appMounted()) show('net')
  })

  // Через 15 секунд без запуска — сообщаем, но не мешаем: если приложение догрузится, оно заменит этот экран
  var slowTimer = setTimeout(function () { show('slow') }, 15000)
})()
