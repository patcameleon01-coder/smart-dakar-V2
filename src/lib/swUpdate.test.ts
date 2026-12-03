import { describe, expect, it } from 'vitest'
import { isTyping } from './swUpdate'

describe('mise à jour automatique', () => {
  it('ne recharge pas pendant une saisie', () => {
    document.body.innerHTML = '<input id="a"><button id="b">ok</button>'
    ;(document.getElementById('a') as HTMLInputElement).focus()
    expect(isTyping()).toBe(true)
    ;(document.getElementById('b') as HTMLButtonElement).focus()
    expect(isTyping()).toBe(false)
  })
})
