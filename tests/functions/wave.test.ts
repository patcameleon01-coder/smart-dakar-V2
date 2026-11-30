// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { hmacSha256Hex, parseWaveEvent, safeEqual, verifyWaveSignature } from '../../supabase/functions/_shared/wave'

const SECRET = 'whsec_test_secret'
const NOW = 1_800_000_000
const body = JSON.stringify({ id: 'AE_1', type: 'checkout.session.completed', data: { id: 'cos-1', amount: '10000', currency: 'XOF', payment_status: 'succeeded', client_reference: 'pay-1' } })

async function header(ts: number, b = body, secret = SECRET) {
  return `t=${ts},v1=${await hmacSha256Hex(secret, String(ts) + b)}`
}

describe('signature Wave', () => {
  it('accepte une signature valide récente', async () => {
    expect(await verifyWaveSignature(await header(NOW), body, SECRET, NOW)).toEqual({ ok: true })
  })
  it('accepte si une des signatures v1 correspond (rotation de clé)', async () => {
    const h = `t=${NOW},v1=${'0'.repeat(64)},v1=${await hmacSha256Hex(SECRET, String(NOW) + body)}`
    expect((await verifyWaveSignature(h, body, SECRET, NOW)).ok).toBe(true)
  })
  it('rejette un corps modifié', async () => {
    const r = await verifyWaveSignature(await header(NOW), body.replace('10000', '1'), SECRET, NOW)
    expect(r).toEqual({ ok: false, reason: 'mismatch' })
  })
  it('rejette un mauvais secret', async () => {
    expect((await verifyWaveSignature(await header(NOW, body, 'autre'), body, SECRET, NOW)).ok).toBe(false)
  })
  it('rejette un horodatage de plus de 5 minutes (rejeu)', async () => {
    const r = await verifyWaveSignature(await header(NOW - 301), body, SECRET, NOW)
    expect(r).toEqual({ ok: false, reason: 'too_old' })
  })
  it('rejette en-tête absent, mal formé, ou secret vide', async () => {
    expect((await verifyWaveSignature(null, body, SECRET, NOW)).reason).toBe('missing')
    expect((await verifyWaveSignature('garbage', body, SECRET, NOW)).reason).toBe('malformed')
    expect((await verifyWaveSignature(await header(NOW), body, '', NOW)).reason).toBe('missing')
  })
  it('compare en temps constant', () => {
    expect(safeEqual('abcd', 'abcd')).toBe(true)
    expect(safeEqual('abcd', 'abce')).toBe(false)
    expect(safeEqual('abc', 'abcd')).toBe(false)
  })
})

describe('analyse des événements', () => {
  it('complété + succeeded → succeeded', () => {
    expect(parseWaveEvent(JSON.parse(body))).toMatchObject({ eventId: 'AE_1', providerRef: 'cos-1', status: 'succeeded', amountXof: 10000, currency: 'XOF' })
  })
  it('payment_failed → failed', () => {
    const e = parseWaveEvent({ id: 'AE_2', type: 'checkout.session.payment_failed', data: { id: 'cos-2', amount: '5000', currency: 'XOF' } })
    expect(e?.status).toBe('failed')
  })
  it('complété mais paiement non abouti → aucun statut', () => {
    const e = parseWaveEvent({ id: 'AE_3', type: 'checkout.session.completed', data: { id: 'cos-3', amount: '5000', currency: 'XOF', payment_status: 'processing' } })
    expect(e?.status).toBeNull()
  })
  it('ignore les autres types et les charges invalides', () => {
    expect(parseWaveEvent({ id: 'x', type: 'merchant.payment_received', data: {} })).toBeNull()
    expect(parseWaveEvent(null)).toBeNull()
    expect(parseWaveEvent({ type: 'checkout.session.completed' })).toBeNull()
  })
})
