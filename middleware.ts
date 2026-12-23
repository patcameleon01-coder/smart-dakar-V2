// Contrôle placé devant le site (Vercel Routing Middleware) : refuse les robots d'extraction et les scripts.
// Autorisés : navigateurs, moteurs de recherche, aperçus de liens. robots.txt reste lisible par tous
// pour que les robots honnêtes y trouvent l'interdiction.
import { isBlockedAgent } from './api/_botGuard'

// Tout sauf les fichiers de l'application (déjà servis une fois la page autorisée).
export const config = {
  matcher: '/((?!assets/|icons/|logos/|locales/).*)',
}

export default function middleware(request: Request): Response | undefined {
  const { pathname } = new URL(request.url)
  if (pathname === '/robots.txt') return undefined
  // « x-simule-agent » ne sert qu'à tester : il ne peut que rendre la requête plus suspecte, jamais moins.
  const simulated = request.headers.get('x-simule-agent')
  const blocked = isBlockedAgent(request.headers.get('user-agent')) || (simulated !== null && isBlockedAgent(simulated))
  if (!blocked) return undefined
  return new Response('Accès refusé aux robots automatiques.\n', {
    status: 403,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  })
}
