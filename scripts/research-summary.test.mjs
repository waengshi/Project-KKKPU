import { describe, expect, it } from 'vitest'
import { parseCsv, summarize, susScore } from './research-summary.mjs'

describe('SUS', () => {
  it('считает балл по стандартной формуле', () => {
    expect(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBe(100)
    expect(susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5])).toBe(0)
    expect(susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 3])).toBe(50)
    expect(susScore([4, 2, 4, 2, 4, 2, 4, 2, 4, 2])).toBe(75)
  })
  it('не считает неполную или неверную анкету', () => {
    expect(susScore([5, 1, 5])).toBeNull()
    expect(susScore([6, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBeNull()
    expect(susScore([Number.NaN, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBeNull()
  })
})

describe('CSV и итоги', () => {
  it('читает кавычки, точку с запятой и пропускает комментарии', () => {
    const rows = parseCsv('# пример\nparticipant;task;notes\nУ1;T1;"долго искал, но нашёл"\n')
    expect(rows).toEqual([{ participant: 'У1', task: 'T1', notes: 'долго искал, но нашёл' }])
  })
  it('пустые таблицы — честная строка без цифр', () => {
    expect(summarize([], [])).toMatch(/ещё не проводилось/)
  })
  it('успешность и время по заданиям', () => {
    const u = parseCsv([
      'date,participant,grade,school,device,task,success,time_sec,notes',
      '2026-12-15,У1,9,обычная,Android,T1,1,120,',
      '2026-12-15,У2,10,обычная,Android,T1,0.5,200,',
      '2026-12-15,У3,8,обычная,iPhone,T1,1,80,',
    ].join('\n'))
    const s = parseCsv('participant,q1,q2,q3,q4,q5,q6,q7,q8,q9,q10\nУ1,4,2,4,2,4,2,4,2,4,2\nУ2,5,1,5,1,5,1,5,1,5,1\n')
    const md = summarize(u, s)
    expect(md).toContain('Участников: **3**')
    expect(md).toContain('| 3 | 2 (67%) | 1 | 100 |')
    expect(md).toContain('SUS: среднее **87,5**')
  })
})
