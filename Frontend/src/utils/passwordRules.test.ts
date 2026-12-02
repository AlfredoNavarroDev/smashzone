import { describe, expect, it } from 'vitest'
import { validarPasswordSegura } from './passwordRules'

describe('validarPasswordSegura', () => {
  it('acepta una contraseña con minúscula, mayúscula, número y 8+ caracteres', () => {
    expect(validarPasswordSegura('Abcdef12')).toBeNull()
  })

  it('rechaza menos de 8 caracteres', () => {
    expect(validarPasswordSegura('Abc12')).toBe('La contraseña debe tener al menos 8 caracteres.')
  })

  it('rechaza sin mayúscula', () => {
    expect(validarPasswordSegura('abcdefg1')).toBe('La contraseña debe incluir una mayúscula.')
  })

  it('rechaza sin minúscula', () => {
    expect(validarPasswordSegura('ABCDEFG1')).toBe('La contraseña debe incluir una minúscula.')
  })

  it('rechaza sin número', () => {
    expect(validarPasswordSegura('Abcdefgh')).toBe('La contraseña debe incluir un número.')
  })
})
