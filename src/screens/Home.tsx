import { useState } from 'react'
import { CAT, DAYL, DAYS, EQS, LAD, MONL, ORDER, X, type Equip } from '../data/exercises'
import { completeQuest, goalOf } from '../logic/actions'
import { addD, dkey, dow, monday, weekKey } from '../logic/dates'
import { incr, lockedNext, nextR, range, tgtTxt, uniS } from '../logic/exercise'
import { plan } from '../logic/plan'
import { weeklyStatus } from '../logic/quests'
import { doneDays, missedDays, nextTrainingDay, nS, retestDue, weeks } from '../logic/weeks'
import { lvl, totalXP } from '../logic/xp'
import { BADGES } from '../logic/badges'
import type { PlayerKind } from '../logic/player'
import { ExerciseSheet } from '../components/ExerciseSheet'
import { Figure } from '../components/Figure'
import { Heatmap } from '../components/Heatmap'
import { RetestDialog } from '../components/RetestDialog'
import { BadgeGrid, LevelRing } from '../components/ui'
import { fmtPts, plural } from '../components/format'
import { useStore } from '../store/store'

export function Home({ onStart }: { onStart: (k: PlayerKind) => void }) {
  const { state: s, apply, celebrate } = useStore()
  const [sheet, setSheet] = useState<string | null>(null)
  const [retest, setRetest] = useState(false)
  const P = s.profile!
  const now = new Date()
  const tk = dkey(now)
  const wd = dow(now)
  const p = plan(s, 'full')
  const w = weeks(s, now)
  const L = lvl(totalXP(s))
  const doneToday = s.hist.some((h) => h.d === tk && h.k !== 'warm')
  const planned = P.days.includes(wd)
  const missed = missedDays(s, now)
  const rt = retestDue(s, now)
  const nd = nextTrainingDay(s, now)
  const quest = s.quests[tk]
  const weekly = weeklyStatus(s, weekKey(now))
  const g = goalOf(s)

  const status = doneToday
    ? `Séance faite aujourd’hui. Prochaine : ${nd !== null ? DAYL[nd] : '—'}.`
    : planned
      ? `Jour d’entraînement · rendez-vous à ${P.time}`
      : 'Jour de repos · une séance en plus compte quand même'

  const mon = monday(now)
  const done = doneDays(s)

  return (
    <>
      <section className="band hot">
        <div className="wrap home">
          <div className="mission">
            <p className="dt">
              Salut {P.name} · {DAYL[wd]} {now.getDate()} {MONL[now.getMonth()]}
            </p>
            <h1>{p.day === 'A' ? 'Séance force' : 'Séance volume'}</h1>
            <p className="mut">
              {status} · environ {Math.round(p.est / 60)} min · {p.rounds} tours
            </p>
            {missed.length >= 2 && !doneToday && (
              <div className="note alert">
                <span>
                  {missed.length} séances prévues ratées d’affilée. On relance la machine tout
                  doucement : juste 2 minutes, maintenant.
                </span>
                <button className="btn sm" onClick={() => onStart('just2')}>
                  Juste 2 minutes
                </button>
              </div>
            )}
            {missed.length === 1 && !doneToday && (
              <div className="note">
                <span>
                  Tu as raté {DAYL[dow(missed[0])]}. Pas grave. Règle d’or : jamais deux fois de
                  suite. Même 5 minutes aujourd’hui, ça compte.
                </span>
              </div>
            )}
            {rt && (
              <div className="note">
                <span>
                  {rt === 'first'
                    ? 'Fais ton test de départ pour caler ton niveau (5 min).'
                    : 'Test du mois : mesure tes progrès (5 min).'}
                </span>
                <button className="btn sm" onClick={() => setRetest(true)}>
                  Faire le test
                </button>
              </div>
            )}
            <ul className="exl">
              {p.items.map((it) => {
                const x = X[it.id]
                return (
                  <li key={it.c}>
                    <button
                      onClick={() => setSheet(it.id)}
                      aria-label={`${x.n} : voir comment faire`}
                    >
                      <Figure id={it.id} still className="mini-fig" label={x.n} />
                      <div>
                        <b>{x.n}</b>
                        <small>
                          {CAT[it.c][0]} · niveau {LAD[it.c].indexOf(it.id) + 1}
                          {it.main ? '' : ' · volume'}
                        </small>
                      </div>
                      <div className="tg">
                        {p.rounds} × {tgtTxt(it.id, it.tgt)}
                        <small>{uniS(x).trim()}</small>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="row cta">
              <button className="btn ink big" onClick={() => onStart('full')}>
                C’est parti
              </button>
              <button className="btn big" onClick={() => onStart('just2')}>
                Juste 2 minutes
              </button>
              <button className="btn big" onClick={() => onStart('mini')}>
                Mode flemme · 5 min
              </button>
            </div>
            <p className="hint">
              Pas envie ? Lance « Juste 2 minutes ». Tu as le droit d’arrêter après. En général, on
              continue.
            </p>
          </div>

          <aside className="card">
            <div className="lv">
              <LevelRing L={L} />
              <div style={{ flex: 1 }}>
                <h2>{L.t}</h2>
                <p className="mut">
                  Niveau {L.L} · {L.cur} / {L.span} XP
                </p>
                <div className="xpb">
                  <i style={{ width: `${Math.round((L.cur / L.span) * 100)}%` }} />
                </div>
              </div>
            </div>
            <div className="stats">
              <div className="stat">
                <b>{w.streak}</b>
                <span>{plural(w.streak, 'semaine')} d’affilée</span>
              </div>
              <div className="stat">
                <b>
                  {fmtPts(w.pts)}/{w.goal}
                </b>
                <span>séances cette semaine</span>
              </div>
              <div className="stat">
                <b>{w.jokers}</b>
                <span>{plural(w.jokers, 'joker')}</span>
              </div>
              <div className="stat">
                <b>{nS(s)}</b>
                <span>séances au total</span>
              </div>
            </div>
            <div>
              <p className="lbl s">Ta semaine</p>
              <div className="wk">
                {DAYS.map((n, i) => {
                  const k = dkey(addD(mon, i))
                  const cl = [
                    P.days.includes(i) ? 'pl' : '',
                    done.has(k) ? 'dn' : '',
                    k === tk ? 'td' : '',
                  ]
                  return (
                    <span key={n} className={cl.join(' ').trim()} title={DAYL[i]}>
                      {n[0]}
                    </span>
                  )
                })}
              </div>
            </div>
            <div>
              <p className="lbl s">Prochains déblocages</p>
              <ul className="ul2">
                {ORDER.map((c) => {
                  const pr = s.prog[c]
                  const [mn, mx] = range(pr.rung, P.goal)
                  const inc = incr(pr.rung, P.goal)
                  const nx = nextR(c, pr.rung, P.equip)
                  const lk = lockedNext(c, pr.rung, P.equip)
                  const pct = Math.max(
                    4,
                    Math.min(100, Math.round(((pr.target - mn) / (mx + inc - mn)) * 100)),
                  )
                  const left = Math.max(1, Math.ceil((mx + 1 - pr.target) / inc))
                  const target = nx ?? lk ?? pr.rung
                  const missing = lk
                    ? (X[lk].eq.split(',').find((e) => !P.equip.includes(e as Equip)) as Equip)
                    : null
                  const r = nx
                    ? `~${left} ${plural(left, 'séance')}`
                    : lk && missing
                      ? `il faut ${EQS[missing]}`
                      : 'sommet atteint'
                  return (
                    <li key={c}>
                      <div>
                        <span>
                          {CAT[c][0]} → <b>{X[target].n}</b>
                        </span>
                        <span>{r}</span>
                      </div>
                      <div className="pb">
                        <i style={{ width: `${nx ? pct : 100}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          </aside>
        </div>
      </section>

      <section className="band">
        <div className="wrap quests">
          {quest && (
            <div className={`qcard${quest.done ? ' done' : ''}`}>
              <span className="lab2">Quête du jour · +{quest.xp} XP</span>
              <p>{quest.text}</p>
              <div className="row">
                {quest.done ? (
                  <span className="qdone">Quête réussie ✓</span>
                ) : (
                  <button
                    className="btn ink"
                    onClick={() => {
                      const r = apply((st) => completeQuest(st))
                      celebrate(r)
                    }}
                  >
                    C’est fait !
                  </button>
                )}
                {quest.ex && (
                  <button className="btn" onClick={() => setSheet(quest.ex!)}>
                    Voir l’exo
                  </button>
                )}
              </div>
            </div>
          )}
          {weekly && (
            <div className={`qcard${weekly.met ? ' done' : ''}`}>
              <span className="lab2">Défi de la semaine · +50 XP</span>
              <p>{weekly.title}</p>
              <div>
                <div className="pb bl">
                  <i
                    style={{
                      width: `${Math.min(100, Math.round((weekly.done / weekly.goal) * 100))}%`,
                    }}
                  />
                </div>
                <p className="mut" style={{ marginTop: 6, fontSize: 15 }}>
                  {weekly.met ? (
                    <span className="qdone">Défi relevé ✓</span>
                  ) : (
                    <>
                      {weekly.rec.id === 'holds'
                        ? `${Math.floor(weekly.done / 60)} min ${weekly.done % 60} s`
                        : weekly.done}{' '}
                      sur{' '}
                      {weekly.rec.id === 'holds'
                        ? `${weekly.goal / 60} min`
                        : `${weekly.goal} ${weekly.unit}`}{' '}
                      · ça avance tout seul avec tes séances.
                    </>
                  )}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap g2">
          <div className="sec">
            <h2>Ta régularité</h2>
            <p className="mut">16 dernières semaines. Ne casse pas la chaîne.</p>
            <Heatmap s={s} now={now} />
          </div>
          <div className="sec">
            <h2>Comment tu progresses</h2>
            <ul className="how2">
              <li>
                <b>L’objectif monte.</b> Tu réussis toutes tes séries ? La prochaine fois, c’est{' '}
                {g.r[1] <= 10 ? '1 répétition' : '2 répétitions'} (ou 5 secondes) de plus.
              </li>
              <li>
                <b>L’exo suivant se débloque.</b> Au bout de la fourchette ({g.r[0]} à {g.r[1]}{' '}
                répétitions, {g.s[0]} à {g.s[1]} s), tu passes au niveau au-dessus.
              </li>
              <li>
                <b>Force puis volume.</b> Une séance sur deux reprend l’exo d’avant avec plus de
                répétitions : ça varie et ça construit la base.
              </li>
              <li>
                <b>Semaine réussie = {P.days.length} séances.</b> Une mini compte pour une demi. 3
                semaines réussies te donnent un joker qui sauve une semaine ratée.
              </li>
              <li>
                <b>Jamais deux fois de suite.</b> Rater un jour, ça arrive. Deux, c’est le début de
                l’abandon.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap sec">
          <h2>Badges</h2>
          <p className="mut">
            {Object.keys(s.badges).length} sur {BADGES.length} · chaque badge rapporte 25 XP.
          </p>
          <BadgeGrid s={s} />
        </div>
      </section>

      {sheet && <ExerciseSheet id={sheet} s={s} onClose={() => setSheet(null)} />}
      {retest && <RetestDialog onClose={() => setRetest(false)} />}
    </>
  )
}
