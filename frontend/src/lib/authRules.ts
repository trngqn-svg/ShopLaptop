// Client copy of the rules in docs/api/auth.md. The server still checks everything.

// Same characters as ASP.NET Core Identity: only A-Z, a-z and 0-9 count as letters and digits.
export const PASSWORD_RULES = [
  { label: 'At least 6 characters', test: (p: string) => p.length >= 6 },
  { label: 'An uppercase letter (A–Z)', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'A lowercase letter (a–z)', test: (p: string) => /[a-z]/.test(p) },
  { label: 'A number (0–9)', test: (p: string) => /[0-9]/.test(p) },
  { label: 'A symbol, such as ! or #', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
]

// As loose as the server's check, so nobody with an existing account is refused here.
export const emailError = (email: string) =>
  email.trim() === '' ? 'Enter your email.' : /^[^@]+@[^@]+$/.test(email) ? undefined : 'Enter a valid email, like name@example.com.'

export const newPasswordError = (password: string) =>
  password === '' ? 'Enter a password.' : PASSWORD_RULES.every((r) => r.test(password)) ? undefined : 'Your password doesn’t meet every condition below.'
