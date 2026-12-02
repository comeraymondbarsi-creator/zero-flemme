import { useRegisterSW } from 'virtual:pwa-register/react'

/** Bandeau « nouvelle version » : la mise à jour ne s'installe que quand on le décide (jamais en pleine séance). */
export function UpdateBanner({ hidden, noTabs }: { hidden: boolean; noTabs?: boolean }) {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // vérifie les mises à jour toutes les heures quand l'appli reste ouverte
      if (reg) setInterval(() => void reg.update().catch(() => undefined), 60 * 60 * 1000)
    },
  })
  if (hidden || (!needRefresh && !offlineReady)) return null
  return (
    <div className={`banner${noTabs ? ' low' : ''}`} role="status">
      {needRefresh ? (
        <>
          <span>Nouvelle version de Zéro Flemme prête.</span>
          <div className="row">
            <button className="btn sm or" onClick={() => void updateServiceWorker(true)}>
              Mettre à jour
            </button>
            <button className="btn sm" onClick={() => setNeedRefresh(false)}>
              Plus tard
            </button>
          </div>
        </>
      ) : (
        <>
          <span>L’appli marche maintenant sans internet.</span>
          <button className="btn sm" onClick={() => setOfflineReady(false)}>
            OK
          </button>
        </>
      )}
    </div>
  )
}
