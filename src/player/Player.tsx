import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ANIMS } from '../anim/poses'
import { CAT, X } from '../data/exercises'
import { completeSession, markSeen, type SessionResult } from '../logic/actions'
import { tgtTxt, uniS } from '../logic/exercise'
import { plan, type Step } from '../logic/plan'
import {
  currentMove,
  isHold,
  logs,
  nextWork,
  progressPct,
  quitMessage,
  reduce,
  remaining,
  type Action,
  type PlayerState,
} from '../logic/player'
import type { Feedback } from '../logic/state'
import { GuideBullets } from '../components/Demo'
import { MoveGuide } from '../components/ExerciseSheet'
import { Figure } from '../components/Figure'
import { useBackClose } from '../components/hooks'
import { Modal } from '../components/Modal'
import { BadgeIcon, TimerRing } from '../components/ui'
import { fmtPts } from '../components/format'
import { badgeById } from '../logic/badges'
import { keepAwake } from '../services/wakeLock'
import { unlockAudio } from '../services/audio'
import { hush, say } from '../services/voice'
import { useStore } from '../store/store'
import { runEffects } from './effects'
import { useMetronome } from './useMetronome'

const HEALTH_TIPS = [
  'Ce soir : dors bien. C’est pendant le sommeil que le muscle se construit.',
  'Mange à ta faim aujourd’hui : ton corps a besoin d’énergie pour progresser.',
  'Bois un grand verre d’eau.',
  'Courbatures demain ? C’est normal. Douleur dans une articulation ? On arrête l’exo.',
  'La technique d’abord : mieux vaut 8 répétitions propres que 12 bâclées.',
]

const moveName = (id: string, s?: Step) =>
  X[id]?.n ?? (s && (s.k === 'warm' || s.k === 'fin') ? s.n : id)

/** Séance 100 % guidée, en plein écran. */
export function Player({ initial, onClose }: { initial: PlayerState; onClose: () => void }) {
  const { state, apply, celebrate, update } = useStore()
  const ctx = useRef(state)
  useEffect(() => {
    ctx.current = state
  })
  const [ps, setPs] = useState(initial)
  const psRef = useRef(initial)
  const [quit, setQuit] = useState(false)
  const [pain, setPain] = useState(false)
  const [review, setReview] = useState<string | null>(null)
  const [result, setResult] = useState<SessionResult | null>(null)
  const autoPaused = useRef(false)
  const [cycle, setCycle] = useState(0)

  const dispatch = useCallback(
    (a: Action) => {
      const { ps: next, fx } = reduce(psRef.current, a, Date.now(), ctx.current)
      psRef.current = next
      setPs(next)
      runEffects(fx, ctx.current)
      const seen = fx.flatMap((e) => (e.t === 'seen' ? [e.id] : []))
      if (seen.length) update((s) => markSeen(s, seen))
    },
    [update],
  )

  // horloge
  useEffect(() => {
    const id = window.setInterval(() => {
      const p = psRef.current
      if (p.status === 'run' && p.timer && !p.timer.paused) dispatch({ type: 'tick' })
    }, 200)
    return () => window.clearInterval(id)
  }, [dispatch])

  // écran allumé
  useEffect(() => {
    void keepAwake(true)
    document.body.style.overflow = 'hidden'
    return () => {
      void keepAwake(false)
      hush()
      document.body.style.overflow = ''
    }
  }, [])

  // fin de séance
  const finishWith = useCallback(
    (fb: Feedback | null) => {
      const p = psRef.current
      if (!p.final) return
      const r = apply((s) =>
        completeSession(
          s,
          { final: p.final!, logs: logs(p), sets: p.sets, j2: p.j2, day: p.plan.day, t0: p.t0 },
          fb,
        ),
      )
      setResult(r)
      celebrate(r)
      if (ctx.current.voice)
        say(
          r.ups.length
            ? `Nouvel exercice débloqué : ${X[r.ups[0]].n} !`
            : r.final === 'full'
              ? 'Séance validée.'
              : 'Ça compte aussi. Bravo.',
        )
    },
    [apply, celebrate],
  )
  useEffect(() => {
    if (ps.status === 'end' && !result) finishWith(null)
    if (ps.status === 'closed') onClose()
  }, [ps.status, result, finishWith, onClose])

  const step = ps.steps[ps.i] as Step | undefined
  const repSet =
    ps.status === 'run' && step?.k === 'set' && !isHold(step) && ps.phase !== 'discover'
  const tempo = step?.k === 'set' ? ANIMS[step.id]?.tempo : undefined
  useMetronome(state.metro && repSet && state.sound && !ps.pausedAll, tempo, `${ps.i}-${cycle}`)

  /** Met en pause « pour l'instant » (fenêtre ouverte) : on reprendra à la fermeture. */
  const holdOn = useCallback(() => {
    if (psRef.current.status !== 'run' || psRef.current.pausedAll) return
    dispatch({ type: 'pause' })
    autoPaused.current = true
  }, [dispatch])
  const holdOff = useCallback(() => {
    if (!autoPaused.current) return
    autoPaused.current = false
    dispatch({ type: 'resume' })
  }, [dispatch])

  const openQuit = useCallback(() => {
    if (psRef.current.status !== 'run') return
    holdOn()
    setQuit(true)
  }, [holdOn])
  // bouton retour d'Android pendant la séance : on demande toujours avant de quitter
  useBackClose(!result, openQuit, true)
  useBackClose(!!result, onClose)

  const openReview = (id: string) => {
    holdOn()
    setReview(id)
  }

  const pct = result ? 100 : progressPct(ps)
  const running = ps.status === 'run'
  const cls =
    result || !running
      ? ps.status === 'feedback' && !result
        ? 'ov work'
        : 'ov'
      : ps.pausedAll || ps.phase === 'intro' || ps.phase === 'discover'
        ? 'ov'
        : step?.k === 'warm'
          ? 'ov warm'
          : step?.k === 'set' || step?.k === 'fin'
            ? 'ov work'
            : 'ov'

  const bar = (
    <>
      <div className="pbar">
        {!result && running && (
          <button className="pbtn" onClick={openQuit}>
            Quitter
          </button>
        )}
        <span className="sp" />
        <button
          className="pbtn"
          aria-pressed={state.voice}
          onClick={() => {
            if (state.voice) hush()
            update((s) => ({ ...s, voice: !s.voice }))
          }}
        >
          {state.voice ? 'Voix' : 'Voix coupée'}
        </button>
        {repSet && tempo && !ps.pausedAll && (
          <button
            className="pbtn"
            aria-pressed={state.metro}
            onClick={() => {
              setCycle((c) => c + 1)
              update((s) => ({ ...s, metro: !s.metro }))
            }}
          >
            Tempo
          </button>
        )}
        {!result && running && (
          <button
            className="pbtn"
            onClick={() => {
              autoPaused.current = false
              dispatch({ type: ps.pausedAll ? 'resume' : 'pause' })
            }}
          >
            {ps.pausedAll ? 'Reprendre' : 'Pause'}
          </button>
        )}
      </div>
      <div className="prow">
        <div className="trk" aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </div>
        <span className="pct">{pct} % de la séance</span>
      </div>
    </>
  )

  const move = currentMove(ps)

  // nouvel écran : on revient en haut
  const ovRef = useRef<HTMLDivElement>(null)
  const screenKey = `${ps.i}-${ps.phase}-${ps.status}-${ps.pausedAll}-${!!result}`
  useEffect(() => {
    ovRef.current?.scrollTo(0, 0)
  }, [screenKey])

  return createPortal(
    <div
      ref={ovRef}
      className={cls}
      role="dialog"
      aria-modal="true"
      aria-label="Séance guidée"
      onPointerDownCapture={unlockAudio}
    >
      {bar}
      <div className="stage">
        {result ? (
          <Result r={result} onClose={onClose} name={state.profile?.name ?? ''} />
        ) : ps.status === 'feedback' ? (
          <FeedbackView ps={ps} name={state.profile?.name ?? ''} onPick={finishWith} />
        ) : ps.pausedAll && !quit && !review && !pain ? (
          <PauseView
            onResume={() => {
              autoPaused.current = false
              dispatch({ type: 'resume' })
            }}
            onReview={move ? () => setReview(move) : undefined}
            onQuit={openQuit}
          />
        ) : step ? (
          <StepView
            ps={ps}
            step={step}
            dispatch={dispatch}
            metro={state.metro && state.sound && !!tempo}
            cycle={`${ps.i}-${cycle}`}
            onPain={() => {
              holdOn()
              setPain(true)
            }}
            onReview={openReview}
            onChoose={(c) => dispatch({ type: 'choose', choice: c })}
            fullMin={Math.max(1, Math.round(plan(state, 'full').est / 60) - 2)}
          />
        ) : null}
      </div>

      {quit && (
        <Modal
          onClose={() => {
            setQuit(false)
            holdOff()
          }}
          label="Arrêter la séance"
        >
          <h2>Arrêter la séance ?</h2>
          <p>{quitMessage(ps)}</p>
          <div className="row" style={{ marginTop: 18 }}>
            <button
              className="btn ink"
              onClick={() => {
                setQuit(false)
                holdOff()
              }}
            >
              Continuer
            </button>
            <button
              className="btn"
              onClick={() => {
                autoPaused.current = false
                setQuit(false)
                dispatch({ type: 'quit' })
              }}
            >
              Arrêter
            </button>
          </div>
        </Modal>
      )}
      {review && (
        <Modal
          onClose={() => {
            setReview(null)
            holdOff()
          }}
          label="Revoir le mouvement"
        >
          <h2>{moveName(review, step)}</h2>
          <p className="mut">Séance en pause pendant que tu regardes.</p>
          <MoveGuide id={review} compact />
          <div className="row" style={{ marginTop: 18 }}>
            <button
              className="btn ink full"
              onClick={() => {
                setReview(null)
                holdOff()
              }}
            >
              Reprendre la séance
            </button>
          </div>
        </Modal>
      )}
      {pain && (
        <Modal
          onClose={() => {
            setPain(false)
            holdOff()
          }}
          label="Douleur"
        >
          <h2>Douleur ?</h2>
          <p>
            <b>Courbature dans le muscle</b> (ça brûle, ça tire) : c’est normal, tu peux continuer.
          </p>
          <p style={{ marginTop: 8 }}>
            <b>Douleur dans une articulation</b> (genou, épaule, poignet, dos), douleur vive ou qui
            pique : on arrête cet exercice pour aujourd’hui. Si ça dure, parles-en à un adulte ou à
            un médecin.
          </p>
          <div className="ctrl col" style={{ marginTop: 18, maxWidth: 'none' }}>
            <button
              className="btn or big"
              onClick={() => {
                autoPaused.current = false
                setPain(false)
                dispatch({ type: 'pain' })
              }}
            >
              Arrêter cet exo pour aujourd’hui
            </button>
            <button
              className="btn"
              onClick={() => {
                setPain(false)
                holdOff()
              }}
            >
              C’est juste une courbature, je continue
            </button>
          </div>
        </Modal>
      )}
    </div>,
    document.body,
  )
}

// ---------- vues des étapes

function GoButton({ onGo, label = 'Go' }: { onGo: () => void; label?: string }) {
  return (
    <button className="go-btn" onClick={onGo} aria-label={`${label} : démarrer le chrono`}>
      {label}
    </button>
  )
}

function PauseView({
  onResume,
  onReview,
  onQuit,
}: {
  onResume: () => void
  onReview?: () => void
  onQuit: () => void
}) {
  return (
    <>
      <p className="lab">Séance en pause</p>
      <h2 className="exn">Pause</h2>
      <p className="how">Rien ne bouge tant que tu ne reprends pas. Bois un peu d’eau.</p>
      <div className="ctrl col">
        <button className="btn ink big" onClick={onResume}>
          Reprendre
        </button>
        {onReview && (
          <button className="btn big" onClick={onReview}>
            Revoir le mouvement
          </button>
        )}
        <button className="btn" onClick={onQuit}>
          Quitter la séance
        </button>
      </div>
    </>
  )
}

function StepView({
  ps,
  step: s,
  dispatch,
  onPain,
  onReview,
  onChoose,
  fullMin,
  metro,
  cycle,
}: {
  ps: PlayerState
  step: Step
  dispatch: (a: Action) => void
  onPain: () => void
  onReview: (id: string) => void
  onChoose: (c: 'full' | 'mini' | 'stop') => void
  fullMin: number
  metro: boolean
  cycle: string
}) {
  const rem = remaining(ps)
  const dur = ps.timer?.dur ?? 1

  // décompte de départ (après « Je suis prêt »)
  if (ps.phase === 'intro') {
    const first = s.k === 'set' ? X[s.id].n : s.k === 'warm' || s.k === 'fin' ? s.n : ''
    return (
      <>
        <p className="lab">Prêt ? On commence dans…</p>
        <TimerRing rem={rem} dur={dur} label="décompte" />
        {first && (
          <p className="unit">
            D’abord : <b>{first}</b>
          </p>
        )}
        <div className="ctrl">
          <button className="btn" onClick={() => dispatch({ type: 'skip' })}>
            Passer le décompte
          </button>
        </div>
      </>
    )
  }

  // découverte d'un nouvel exercice
  if (ps.phase === 'discover' && s.k === 'set') {
    return (
      <div className="discover">
        <p className="lab">Nouvel exercice · prends 1 minute pour regarder</p>
        <h2 className="exn">{X[s.id].n}</h2>
        <MoveGuide id={s.id} compact />
        <div className="ctrl sticky-go">
          <button className="btn ink big full" onClick={() => dispatch({ type: 'understood' })}>
            J’ai compris
          </button>
        </div>
      </div>
    )
  }

  const reviewBtn = (id: string) => (
    <button className="chipbtn" onClick={() => onReview(id)}>
      <span>Revoir le mouvement</span>
    </button>
  )

  if (s.k === 'warm' || s.k === 'fin') {
    const lab = (
      <>
        <p className="lab">
          {s.k === 'warm' ? 'Échauffement' : 'Défi final'} · {s.i}/{s.of}
        </p>
        <h2 className="exn">{s.n}</h2>
      </>
    )
    if (ps.phase === 'wait')
      return (
        <>
          {lab}
          <Figure id={s.id} className="stage-fig" label={s.n} />
          <p className="how">
            {s.how} {s.k === 'fin' ? '30 secondes à fond.' : `${s.dur} secondes.`}
          </p>
          <GoButton onGo={() => dispatch({ type: 'go' })} />
          <div className="ctrl">
            <button className="btn sm" onClick={() => dispatch({ type: 'skip' })}>
              Passer
            </button>
          </div>
        </>
      )
    if (ps.phase === 'count')
      return (
        <>
          {lab}
          <p className="unit">Prêt…</p>
          <TimerRing rem={rem} dur={dur} label="décompte" />
        </>
      )
    return (
      <>
        {lab}
        <Figure id={s.id} className="stage-fig" label={s.n} />
        <TimerRing rem={rem} dur={dur} />
        <p className="how">
          {s.how}
          {s.k === 'fin' ? ' À fond pendant 30 secondes !' : ''}
        </p>
        <div className="ctrl">
          <button className="btn" onClick={() => dispatch({ type: 'skip' })}>
            Passer
          </button>
        </div>
        <div className="tools">{reviewBtn(s.id)}</div>
      </>
    )
  }
  if (s.k === 'rest') {
    const nx = nextWork(ps.steps, ps.i)
    return (
      <>
        <p className="lab">{s.big ? 'Grosse pause · respire, bois une gorgée d’eau' : 'Repos'}</p>
        <TimerRing rem={rem} dur={dur} />
        <div className="ctrl">
          <button className="btn" onClick={() => dispatch({ type: 'add' })}>
            +15 s
          </button>
          <button className="btn ink" onClick={() => dispatch({ type: 'skip' })}>
            Passer le repos
          </button>
        </div>
        {nx && (
          <button className="nextp" onClick={() => onReview(nx.id)}>
            <Figure id={nx.id} label={nx.k === 'set' ? X[nx.id].n : nx.n} />
            <span>
              Ensuite : <b>{nx.k === 'set' ? X[nx.id].n : nx.n}</b>
              {nx.k === 'set'
                ? ` · ${tgtTxt(nx.id, nx.tgt)}${uniS(X[nx.id])} · série ${nx.set}/${nx.of}`
                : nx.k === 'fin'
                  ? ' · 30 s à fond'
                  : ''}
              <br />
              <small>Touche pour revoir le mouvement</small>
            </span>
          </button>
        )}
      </>
    )
  }
  if (s.k === 'choice')
    return (
      <>
        <p className="lab">Échauffement terminé</p>
        <h2 className="exn">2 minutes faites !</h2>
        <p className="how">
          Le plus dur, c’était de commencer. Maintenant tu choisis, sans pression :
        </p>
        <div className="ctrl col">
          <button className="btn ink big" onClick={() => onChoose('full')}>
            Séance complète · {fullMin} min
          </button>
          <button className="btn big" onClick={() => onChoose('mini')}>
            Version 5 minutes
          </button>
          <button className="btn" onClick={() => onChoose('stop')}>
            J’arrête là, ça compte quand même
          </button>
        </div>
      </>
    )

  // série
  const x = X[s.id]
  const lab = (
    <>
      <p className="lab">
        {CAT[s.c][0]} · Série {s.set}/{s.of}
        {s.main ? '' : ' · volume'}
      </p>
      <h2 className="exn">{x.n}</h2>
    </>
  )
  const how =
    s.set === 1 ? (
      <div className="set-guide">
        <GuideBullets id={s.id} />
      </div>
    ) : (
      <details className="set-guide">
        <summary>Comment faire ?</summary>
        <GuideBullets id={s.id} />
      </details>
    )
  const tools = (
    <div className="tools">
      {reviewBtn(s.id)}
      <button className="chipbtn" onClick={onPain}>
        <span>Douleur ?</span>
      </button>
    </div>
  )
  if (x.t === 'r')
    return (
      <>
        {lab}
        <Figure key={metro ? cycle : 'still'} id={s.id} className="stage-fig" label={x.n} />
        <div className="ctr">
          <button onClick={() => dispatch({ type: 'dec' })} aria-label="Une de moins">
            −
          </button>
          <div>
            <div className="bigN" aria-live="polite">
              {ps.val}
            </div>
            <div className="unit">répétitions{uniS(x)}</div>
          </div>
          <button onClick={() => dispatch({ type: 'inc' })} aria-label="Une de plus">
            +
          </button>
        </div>
        <p className="tip">
          Objectif : {s.tgt}. Rythme : 2 s pour descendre, 1 s pour remonter. Fais-en plus ou moins
          ? Ajuste le chiffre.
        </p>
        <div className="ctrl">
          <button className="btn ink big" onClick={() => dispatch({ type: 'done' })}>
            Série terminée
          </button>
        </div>
        {tools}
        {how}
      </>
    )
  if (ps.phase === 'wait')
    return (
      <>
        {lab}
        <p className="unit">
          {ps.side > 1
            ? 'Change de côté, puis touche Go'
            : `Mets-toi en position · ${s.tgt} s${uniS(x)}`}
        </p>
        <Figure id={s.id} className="stage-fig" label={x.n} />
        <GoButton onGo={() => dispatch({ type: 'go' })} />
        {tools}
        {ps.side === 1 && how}
      </>
    )
  if (ps.phase === 'count')
    return (
      <>
        {lab}
        <p className="unit">
          {ps.sides === 2 ? (ps.side === 1 ? 'Premier côté' : 'Deuxième côté') : 'Prêt…'}
        </p>
        <TimerRing rem={rem} dur={dur} label="décompte" />
      </>
    )
  if (ps.phase === 'ready')
    return (
      <>
        {lab}
        <p className="unit">Mets-toi en position</p>
        <Figure id={s.id} className="stage-fig" label={x.n} />
        <TimerRing rem={rem} dur={dur} />
        <div className="ctrl">
          <button className="btn ink big" onClick={() => dispatch({ type: 'go' })}>
            Je suis prêt
          </button>
        </div>
        {how}
      </>
    )
  if (ps.phase === 'hold')
    return (
      <>
        {lab}
        <p className="unit">
          {ps.sides === 2 ? `${ps.side === 1 ? 'Premier côté' : 'Deuxième côté'} · ` : ''}Tiens bon
          !
        </p>
        <Figure id={s.id} className="stage-fig small" label={x.n} />
        <TimerRing rem={rem} dur={dur} />
        <p className="tip">
          Objectif : {s.tgt} secondes{uniS(x)}. Respire normalement.
        </p>
        <div className="ctrl">
          <button className="btn" onClick={() => dispatch({ type: 'letgo' })}>
            J’ai lâché
          </button>
        </div>
        {tools}
      </>
    )
  if (ps.phase === 'switch')
    return (
      <>
        {lab}
        <p className="unit">Change de côté</p>
        <TimerRing rem={rem} dur={dur} />
        <div className="ctrl">
          <button className="btn ink" onClick={() => dispatch({ type: 'go' })}>
            Je suis prêt
          </button>
        </div>
      </>
    )
  return (
    <>
      {lab}
      <p className="unit">
        Tenu combien de temps{ps.sides === 2 ? ' (côté le plus faible)' : ''} ?
      </p>
      <div className="ctr">
        <button onClick={() => dispatch({ type: 'dec' })} aria-label="5 secondes de moins">
          −
        </button>
        <div>
          <div className="bigN" aria-live="polite">
            {ps.val}
          </div>
          <div className="unit">secondes</div>
        </div>
        <button onClick={() => dispatch({ type: 'inc' })} aria-label="5 secondes de plus">
          +
        </button>
      </div>
      <div className="ctrl">
        <button className="btn ink big" onClick={() => dispatch({ type: 'done' })}>
          Valider
        </button>
      </div>
    </>
  )
}

function FeedbackView({
  ps,
  name,
  onPick,
}: {
  ps: PlayerState
  name: string
  onPick: (f: Feedback) => void
}) {
  const mins = Math.max(1, Math.round((ps.now - ps.t0) / 60000))
  return (
    <>
      <p className="lab">
        Séance terminée · {mins} min · {ps.sets} séries
      </p>
      <h2 className="exn pop">Bravo {name} !</h2>
      <p className="how">
        C’était comment ? Ta réponse règle la difficulté de la prochaine séance.
      </p>
      <div className="ctrl col">
        <button className="btn big" onClick={() => onPick('easy')}>
          Trop facile
        </button>
        <button className="btn ink big" onClick={() => onPick('ok')}>
          Parfait
        </button>
        <button className="btn big" onClick={() => onPick('hard')}>
          Trop dur
        </button>
      </div>
    </>
  )
}

function Result({ r, onClose, name }: { r: SessionResult; onClose: () => void; name: string }) {
  const head =
    r.final === 'full'
      ? 'Séance validée'
      : r.final === 'mini'
        ? 'Mini-séance validée'
        : 'Ça compte aussi'
  const msg =
    r.final === 'warm'
      ? 'Tu es venu même sans envie : c’est exactement comme ça qu’on garde l’habitude.'
      : r.final === 'mini'
        ? 'Une mini-séance vaut une demi-séance pour ta semaine. La chaîne continue.'
        : 'Chaque séance réussie rapproche ton prochain déblocage.'
  const [tip] = useState(() => HEALTH_TIPS[Math.floor(Math.random() * HEALTH_TIPS.length)])
  return (
    <>
      <p className="lab">{head}</p>
      <div className="bigN pop" style={{ color: 'var(--or)' }}>
        +{r.xp}
      </div>
      <p className="unit">
        XP gagnés · niveau {r.after.L} ({r.after.t})
      </p>
      <p className="how">{msg}</p>
      <div className="res">
        {r.levelUp && (
          <div className="hl">
            <b>Niveau {r.after.L} atteint !</b> Tu passes « {r.after.t} ».
          </div>
        )}
        {r.ups.map((id) => (
          <div key={id} className="hl">
            <b>Nouvel exercice débloqué : {X[id].n}</b>
            <br />
            <small>Tu le découvriras en détail au début de ta prochaine séance.</small>
          </div>
        ))}
        {r.downs.map((id) => (
          <div key={id}>
            <b>On ajuste : {X[id].n}</b>
            <br />
            <small>Un cran plus simple pour mieux repartir. Tu remonteras vite.</small>
          </div>
        ))}
        {r.notes.map((n) => (
          <div key={n.c}>
            <b>{X[n.id].n}</b>
            <br />
            {n.from < n.to ? 'Objectif monté' : 'Objectif ajusté'} : {tgtTxt(n.id, n.from)} →{' '}
            <b>{tgtTxt(n.id, n.to)}</b>
          </div>
        ))}
        {r.records.map((rec) => (
          <div key={rec.id}>
            <b>Record perso : {X[rec.id].n}</b> · {tgtTxt(rec.id, rec.prev)} →{' '}
            <b>{tgtTxt(rec.id, rec.v)}</b>
          </div>
        ))}
        {r.badges.map((id) => (
          <div key={id} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <BadgeIcon id={id} on size={36} />
            <span>
              <b>Badge : {badgeById(id)?.n}</b>
              <br />
              <small>{badgeById(id)?.d}</small>
            </span>
          </div>
        ))}
        {r.weeklyMet && (
          <div className="hl">
            <b>Défi de la semaine relevé !</b> +50 XP
          </div>
        )}
        <div>
          Cette semaine :{' '}
          <b>
            {fmtPts(r.week.pts)} / {r.week.goal}
          </b>{' '}
          séance{r.week.goal > 1 ? 's' : ''}
          {r.week.pts >= r.week.goal ? ' · objectif atteint !' : ''}
        </div>
        <div>
          <small>
            {name ? `${name}, ` : ''}
            {tip.charAt(0).toLowerCase() + tip.slice(1)}
          </small>
        </div>
      </div>
      <div className="ctrl">
        <button className="btn ink big" onClick={onClose}>
          Terminer
        </button>
      </div>
    </>
  )
}
