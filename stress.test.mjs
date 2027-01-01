// Post-run fault injection on the frozen synthetic orders. No inference or I/O beyond fixtures.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { decode } from './contract.mjs'
import { inspect } from './guard.mjs'

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
const orders = read('cases.json')
const log = read('preflight.json')
const expected = read('expected.json')
const observed = decode(orders, log.answer)

assert.equal(orders.length, 12)
for (const order of orders) {
  const { id } = order
  const count = observed[id]
  // Check the unchanged decision first so an always-block implementation fails.
  assert.equal(inspect(order, count).state, expected[id], id)
  const rest = { ...observed }
  delete rest[id]

  test(id + ' / missing ID rejects the batch', () => {
    assert.throws(() => decode(orders, JSON.stringify(rest)), /incompleta/)
  })
  test(id + ' / repeated ID rejects the batch even when the value agrees', () => {
    // Preserve the duplicate key that an object literal would silently overwrite.
    const duplicate = log.answer.trim().slice(0, -1) + ',"' + id + '":' + count + '}'
    assert.throws(() => decode(orders, duplicate), /repetido/)
  })
  test(id + ' / unknown replacement ID rejects a full-length batch', () => {
    const reply = JSON.stringify({ ...rest, 'XX-999': count })
    assert.throws(() => decode(orders, reply), /inesperado/)
  })
  for (const [label, value] of [['incremented', count + 1], ['null', null]]) {
    test(id + ' / ' + label + ' estimate cannot authorize a match on this fixture', () => {
      const reply = JSON.stringify({ ...observed, [id]: value })
      const estimate = decode(orders, reply)[id]
      assert.notEqual(inspect(order, estimate).state, 'ok')
    })
  }
  test(id + ' / one extra packed box cannot match on this fixture', () => {
    const changed = { ...order, packed: order.packed + 1 }
    assert.notEqual(inspect(changed, count).state, 'ok')
  })
  test(id + ' / cancellation overrides the previously recorded count', () => {
    const changed = { ...order, notes: [...order.notes, 'Cancelar tudo.'] }
    assert.equal(inspect(changed, count).state, 'hold')
  })
}
