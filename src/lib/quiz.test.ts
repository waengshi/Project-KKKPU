import { describe, expect, it } from 'vitest'
import { ageFromGrade, hoursFromAnswers, pickOpportunities, rankPaths, scorePaths } from './quiz'
import { bundledDataset } from '../data'

describe('quiz logic', () => {
  it('scores answers by weights', () => {
    const s = scorePaths({ hands: 0, people: 1, value: 1, learn: 1 })
    expect(s.tech).toBe(3 + 2 + 2)
    expect(s.biz).toBe(1 + 3 + 1)
  })

  it('returns explore mode when nothing fits', () => {
    const r = rankPaths({ hands: 3, people: 3 })
    expect(r.explore).toBe(true)
    expect(r.items.map((i) => i.id)).toEqual(['tech', 'food', 'care'])
  })

  it('breaks ties by path order', () => {
    const r = rankPaths({ learn: 0 }) // food 2, craft 2
    expect(r.items[0].id).toBe('food')
    expect(r.items[1].id).toBe('craft')
  })

  it('maps grade to age and hours default', () => {
    expect(ageFromGrade(8)).toBe(14)
    expect(hoursFromAnswers({})).toBe(5)
    expect(hoursFromAnswers({ hours: 2 })).toBe(10)
  })

  it('picks age-appropriate opportunities and prefers verified ones', () => {
    const { best, later } = pickOpportunities(bundledDataset.opportunities, 'tech', 14, 2)
    expect(best).not.toBeNull()
    expect(best!.minAge).toBeLessThanOrEqual(14)
    expect(best!.hours).toBeLessThanOrEqual(2)
    expect(best!.status).not.toBe('demo')
    expect(later?.minAge).toBe(16)
  })
})

describe('bundled dataset integrity', () => {
  const d = bundledDataset
  it('every organization has coordinates in Semey, a source and a check date', () => {
    for (const o of d.organizations) {
      expect(o.lat).toBeGreaterThan(50.3)
      expect(o.lat).toBeLessThan(50.55)
      expect(o.lng).toBeGreaterThan(80.0)
      expect(o.lng).toBeLessThan(80.45)
      expect(o.sources.length).toBeGreaterThan(0)
      expect(o.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(o.name.ru && o.name.kk).toBeTruthy()
      expect(d.categories.some((c) => c.id === o.category)).toBe(true)
    }
  })
  it('official records carry an official contact', () => {
    for (const o of d.organizations.filter((x) => x.status === 'official')) {
      expect(o.website || o.phone || o.email).toBeTruthy()
    }
  })
  it('ids are unique and references resolve', () => {
    const ids = d.organizations.map((o) => o.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const op of d.opportunities) {
      expect(d.paths.some((p) => p.id === op.path)).toBe(true)
      if (op.organizationId) expect(ids).toContain(op.organizationId)
      if (op.status !== 'demo') expect(op.sources.length).toBeGreaterThan(0)
    }
  })
  it('vacancies: dated, sourced, honest about the city and age', () => {
    expect(d.vacancies.length).toBeGreaterThan(0)
    for (const v of d.vacancies) {
      expect(v.url).toMatch(/^https:\/\//)
      expect(v.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(v.minAge).toBeGreaterThanOrEqual(14)
      expect(v.title.ru && v.title.kk && v.note.ru && v.note.kk).toBeTruthy()
      if (!v.inSemey) expect(v.city.ru).toContain('не Семей')
    }
  })
})
