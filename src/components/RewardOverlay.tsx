import { useEffect, useMemo } from 'react'
import { badgeById, BADGE_XP_LABEL } from './rewardText'
import { beep, vibrate } from '../services/audio'
import { useStore } from '../store/store'
import { BadgeIcon } from './ui'
import { useReducedMotion } from './hooks'

/** Animation courte quand on gagne un niveau ou un badge (respecte « réduire les animations »). */
export function RewardOverlay() {
  const { celebrations, dismissCelebration, state } = useStore()
  const reduced = useReducedMotion()
  const c = celebrations[0]
  const bits = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.2
        const d = 90 + (i % 5) * 18
        return {
          ['--dx' as string]: `${Math.cos(a) * d}px`,
          ['--dy' as string]: `${Math.sin(a) * d}px`,
          ['--r' as string]: `${(i * 47) % 360}deg`,
          animationDelay: `${(i % 4) * 30}ms`,
        }
      }),
    // nouvelle salve à chaque récompense
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [c],
  )
  useEffect(() => {
    if (!c) return
    if (state.sound) {
      beep(660, 0.12)
      setTimeout(() => beep(880, 0.12), 120)
      setTimeout(() => beep(1320, 0.3), 240)
    }
    vibrate([40, 60, 120])
  }, [c, state.sound])
  if (!c) return null
  const badge = c.kind === 'badge' ? badgeById(c.id) : null
  return (
    <div
      className="reward"
      role="dialog"
      aria-modal="true"
      aria-label="Récompense"
      onClick={dismissCelebration}
    >
      <div className="rbox" onClick={(e) => e.stopPropagation()}>
        {!reduced && (
          <div className="burst" aria-hidden="true">
            {bits.map((st, i) => (
              <i key={i} style={st} />
            ))}
          </div>
        )}
        <div className="medal" aria-hidden="true">
          {c.kind === 'level' ? (
            <svg viewBox="0 0 140 140">
              <g className="shine">
                {Array.from({ length: 12 }, (_, i) => (
                  <rect
                    key={i}
                    x="67"
                    y="2"
                    width="6"
                    height="22"
                    rx="3"
                    fill="var(--or)"
                    transform={`rotate(${i * 30} 70 70)`}
                    opacity=".5"
                  />
                ))}
              </g>
              <circle cx="70" cy="70" r="44" fill="var(--bl)" />
              <text
                x="70"
                y="88"
                textAnchor="middle"
                fontFamily="Barlow Condensed,sans-serif"
                fontWeight="800"
                fontSize="54"
                fill="#fff"
              >
                {c.L}
              </text>
            </svg>
          ) : (
            <BadgeIcon id={c.id} on size={140} />
          )}
        </div>
        {c.kind === 'level' ? (
          <>
            <h2 className="pop">Niveau {c.L} !</h2>
            <p>
              Tu passes <b>« {c.t} »</b>. Continue comme ça.
            </p>
          </>
        ) : (
          <>
            <h2 className="pop">Badge : {badge?.n}</h2>
            <p>
              {badge?.d} {BADGE_XP_LABEL}
            </p>
          </>
        )}
        <button className="btn ink full" onClick={dismissCelebration} autoFocus>
          {celebrations.length > 1 ? 'Suivant' : 'Trop bien'}
        </button>
      </div>
    </div>
  )
}
