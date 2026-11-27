// The garden's database lives on Neon. The website talks to its Data API with a short-lived
// anonymous token: it can only call the garden's database functions, and those check the member key themselves.
const NEON_HOST: string = import.meta.env.VITE_NEON_HOST || 'ep-ancient-thunder-bhwfoitb.c-10.eu-central-1.aws.neon.tech'
const [NEON_ENDPOINT, ...NEON_REST] = NEON_HOST.split('.')
export const DATA_API_URL = `https://${NEON_ENDPOINT}.apirest.${NEON_REST.join('.')}/neondb/rest/v1`
export const AUTH_URL = `https://${NEON_ENDPOINT}.neonauth.${NEON_REST.join('.')}/neondb/auth`

// The site's main address. Share links use it even when the site was opened through
// another Vercel address; anywhere else (a computer, the tests) links stay local.
const MAIN_SITE = 'https://goldenbloom.vercel.app/'
export const SITE_URL: string =
  import.meta.env.VITE_SITE_URL ||
  (window.location.hostname.endsWith('.vercel.app') ? MAIN_SITE : new URL(import.meta.env.BASE_URL, window.location.origin).href)
