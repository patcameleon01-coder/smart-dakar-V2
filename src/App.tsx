import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Loading } from './components/Ui'
import { AuthProvider } from './lib/auth'
import { FavoritesProvider } from './lib/favorites'
import { PositionProvider } from './lib/position'
import { hasChosenLang } from './i18n'
import { Welcome } from './pages/Welcome'
import { OnboardingPage } from './pages/Onboarding'
import { getPrefs } from './lib/prefs'
import { refreshOfflinePack } from './lib/offlinePack'
import { refreshNearPack } from './lib/nearPack'
import { listEmergencyNumbers } from './lib/api'
import { fetchOnDuty } from './lib/duty'
import { Home } from './pages/Home'
import { EmergencyPage } from './pages/Emergency'

// Pages secondaires : chargées à la demande (déjà mises en cache par le service worker pour le hors-ligne).
// Recherche et fiche : chargées à la demande (premier affichage de l'accueil plus rapide), puis gardées en cache hors ligne.
const SearchPage = lazy(() => import('./pages/Search').then((x) => ({ default: x.SearchPage })))
const Detail = lazy(() => import('./pages/Detail').then((x) => ({ default: x.Detail })))
const FavoritesPage = lazy(() => import('./pages/Favorites').then((x) => ({ default: x.FavoritesPage })))
const TransportPage = lazy(() => import('./pages/Transport').then((x) => ({ default: x.TransportPage })))
const LinesPage = lazy(() => import('./pages/Lines').then((x) => ({ default: x.LinesPage })))
const DiscoverPage = lazy(() => import('./pages/Discover').then((x) => ({ default: x.DiscoverPage })))
const GuidesPage = lazy(() => import('./pages/Guides').then((x) => ({ default: x.GuidesPage })))
const GuidePage = lazy(() => import('./pages/Guides').then((x) => ({ default: x.GuidePage })))
const TipsPage = lazy(() => import('./pages/Tips').then((x) => ({ default: x.TipsPage })))
const OnDutyPage = lazy(() => import('./pages/OnDuty').then((x) => ({ default: x.OnDutyPage })))
const AuthPage = lazy(() => import('./pages/Auth').then((x) => ({ default: x.AuthPage })))
const NewPasswordPage = lazy(() => import('./pages/Auth').then((x) => ({ default: x.NewPasswordPage })))
const ProfilePage = lazy(() => import('./pages/Profile').then((x) => ({ default: x.ProfilePage })))
const ReportsPage = lazy(() => import('./pages/Reports').then((x) => ({ default: x.ReportsPage })))
const ContributePage = lazy(() => import('./pages/Contribute').then((x) => ({ default: x.ContributePage })))
const AboutPage = lazy(() => import('./pages/Legal').then((x) => ({ default: x.AboutPage })))
const PrivacyPage = lazy(() => import('./pages/Legal').then((x) => ({ default: x.PrivacyPage })))
const TermsPage = lazy(() => import('./pages/Legal').then((x) => ({ default: x.TermsPage })))
// Chargement différé : Leaflet, l'espace pro et l'administration n'alourdissent pas le premier affichage.
const MapPage = lazy(() => import('./pages/MapPage').then((m) => ({ default: m.MapPage })))
const ProPage = lazy(() => import('./pages/Pro').then((m) => ({ default: m.ProPage })))
const NewListingPage = lazy(() => import('./pages/Pro').then((m) => ({ default: m.NewListingPage })))
const ManageListingPage = lazy(() => import('./pages/Pro').then((m) => ({ default: m.ManageListingPage })))
const InstallPage = lazy(() => import('./pages/Install').then((m) => ({ default: m.InstallPage })))
const AdminPage = lazy(() => import('./pages/Admin').then((m) => ({ default: m.AdminPage })))

/** Première ouverture : onboarding facultatif, puis redirection vers l'accueil. */
function OnboardingGate({ onDone }: { onDone: () => void }) {
  return <OnboardingPage onDone={onDone} />
}

export default function App() {
  // Paquets hors ligne (hôpitaux, pharmacies 24 h/24, police, numéros d'urgence, lieux autour de chez moi) : rafraîchis en arrière-plan.
  useEffect(() => {
    const go = () => { void refreshOfflinePack(); void refreshNearPack(); void listEmergencyNumbers().catch(() => undefined); void fetchOnDuty().catch(() => undefined) }
    const id = window.setTimeout(go, 3000)
    // Le point « chez moi » peut n'être connu qu'après le chargement des quartiers : seconde tentative.
    const id2 = window.setTimeout(() => void refreshNearPack(), 20000)
    window.addEventListener('online', go)
    return () => { window.clearTimeout(id); window.clearTimeout(id2); window.removeEventListener('online', go) }
  }, [])
  const [welcomed, setWelcomed] = useState(hasChosenLang())
  const [onboarded, setOnboarded] = useState(getPrefs().onboarded)
  // Lien direct (Google, partage WhatsApp, urgences) : on ouvre la page demandée sans passer par l'accueil.
  const deepLink = window.location.pathname !== '/'
  if (!welcomed && !deepLink) return <Welcome onDone={() => setWelcomed(true)} />
  if (!onboarded && !deepLink) return <BrowserRouter><OnboardingGate onDone={() => setOnboarded(true)} /></BrowserRouter>
  return (
    <BrowserRouter>
      <AuthProvider>
        <PositionProvider>
          <FavoritesProvider>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="recherche" element={<SearchPage />} />
                  <Route path="categorie/:slug" element={<SearchPage />} />
                  <Route path="carte" element={<MapPage />} />
                  <Route path="lieu/:slug" element={<Detail />} />
                  <Route path="favoris" element={<FavoritesPage />} />
                  <Route path="transports" element={<TransportPage />} />
                  <Route path="lignes" element={<LinesPage />} />
                  <Route path="decouvrir" element={<DiscoverPage />} />
                  <Route path="guides" element={<GuidesPage />} />
                  <Route path="guides/:profile" element={<GuidePage />} />
                  <Route path="conseils" element={<TipsPage />} />
                  <Route path="urgences" element={<EmergencyPage />} />
                  <Route path="installer" element={<InstallPage />} />
                  <Route path="pharmacies-de-garde" element={<OnDutyPage />} />
                  <Route path="connexion" element={<AuthPage />} />
                  <Route path="nouveau-mot-de-passe" element={<NewPasswordPage />} />
                  <Route path="preferences" element={<OnboardingPage editing />} />
                  <Route path="profil" element={<ProfilePage />} />
                  <Route path="signalements" element={<ReportsPage />} />
                  <Route path="contribuer" element={<ContributePage />} />
                  <Route path="pro" element={<ProPage />} />
                  <Route path="pro/nouvelle-fiche" element={<NewListingPage />} />
                  <Route path="pro/fiche/:id" element={<ManageListingPage />} />
                  <Route path="admin" element={<AdminPage />} />
                  <Route path="confidentialite" element={<PrivacyPage />} />
                  <Route path="conditions" element={<TermsPage />} />
                  <Route path="a-propos" element={<AboutPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </FavoritesProvider>
        </PositionProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
