import { expect, it, vi } from 'vitest'
vi.mock('./ui', () => ({ L: (a: string) => a, Sheet: () => null }))
import { product } from './Scan'
it('reads a product from Open Food Facts', () => {
  expect(product({ status: 0 }, true)).toBe('none')
  expect(product({ status: 1, product: { product_name: 'x', nutriments: {} } }, true)).toBe('empty')
  expect(product({ status: 1, product: { product_name: 'Laban', product_name_ar: 'لبن', serving_quantity: '180', nutriments: { energy_100g: 251, proteins_100g: '3.2' } } }, true)).toEqual({ name: 'لبن', kcal: 60, p: 3.2, c: 0, f: 0, g: 180 })
})
