// Debe seguir exactamente las mismas reglas que PasswordRules.PasswordSegura en el backend
// (Backend/Backend/Validators/Validators.cs) para que el error se muestre antes de pegarle a la API.
export function validarPasswordSegura(password: string): string | null {
  if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.'
  if (!/[a-z]/.test(password)) return 'La contraseña debe incluir una minúscula.'
  if (!/[A-Z]/.test(password)) return 'La contraseña debe incluir una mayúscula.'
  if (!/[0-9]/.test(password)) return 'La contraseña debe incluir un número.'
  return null
}
