// Vite supplies this at build time. Tests and local builds can use relative URLs.
declare const __JAFFA_API_URL__: string | undefined

export function apiUrl(path: string): string {
  const base = typeof __JAFFA_API_URL__ === 'string' ? __JAFFA_API_URL__ : ''
  return `${base}${path}`
}
