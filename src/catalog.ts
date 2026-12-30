import list from './data/catalog.json'
export interface Exercise { id: string; en: string; ar: string; m: [ar: string, en: string, share: number][]; e: [id: string, region: string, ar: string, en: string][] }
export const catalog = list as unknown as Exercise[]
export const byId = new Map(catalog.map((x) => [x.id, x]))
export const muscles = [...new Map(catalog.flatMap((x) => x.m.slice(0, 1)).map((m) => [m[1], m[0]]))]
