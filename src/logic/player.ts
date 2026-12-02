// Machine à états de la séance guidée (V1 : openPlayer/go/holdStart/…).
// Pure : (état, action, maintenant) -> nouvel état + « effets » (voix, bips) que l'interface exécute.
//
// V2.1 : c'est l'utilisateur qui décide quand ça commence.
// - au lancement, décompte 5-4-3-2-1 (« Je suis prêt » a déjà été touché) puis le premier mouvement ;
// - sans « enchaînement automatique » (par défaut), aucun mouvement chronométré (échauffement,
//   gainage, défi cardio) ne démarre tout seul : on attend « Go », puis 3-2-1 ;
// - les repos, eux, restent chronométrés ;
// - écran « Découverte » avant la première série d'un exo jamais vu.

import { X } from '../data/exercises'
import { spokenT } from './exercise'
import { buildSteps, mainSteps, plan, type Plan, type Step } from './plan'
import type { ExLog, Kind, State } from './state'

export type PlayerKind = 'full' | 'mini' | 'just2'

/**
 * intro = décompte de départ, discover = écran Découverte, wait = attend « Go »,
 * count = 3-2-1 avant un mouvement chronométré, ready/switch = préparation chronométrée
 * (enchaînement automatique), hold = gainage en cours, adjust = on note le temps tenu.
 */
export type Phase = 'intro' | 'discover' | 'wait' | 'count' | 'ready' | 'hold' | 'switch' | 'adjust'

/** Décompte au lancement de la séance, et avant chaque mouvement chronométré (secondes). */
export const INTRO = 5
export const COUNT = 3
/** Préparation avant un gainage, et pause pour changer de côté, en mode automatique (secondes). */
export const HOLD_READY = 5
export const HOLD_SWITCH = 5

export interface Timer {
  /** fin prévue (ms) */
  end: number
  /** durée totale (s), sert à dessiner l'anneau */
  dur: number
  paused: boolean
  /** temps restant au moment de la pause (ms) */
  rem: number
}

export interface PlayerState {
  kind: PlayerKind
  plan: Plan
  steps: Step[]
  i: number
  phase: Phase | null
  side: number
  sides: number
  held: number[]
  h0: number
  /** valeur affichée par le compteur */
  val: number
  timer: Timer | null
  lastBeep: number | null
  said: boolean
  log: Record<string, ExLog>
  sets: number
  t0: number
  now: number
  j2: boolean
  /** séance en pause (bouton Pause, disponible partout) */
  pausedAll: boolean
  /** exos découverts pendant cette séance */
  discovered: string[]
  /** run = en cours, feedback = demande « trop facile / parfait / trop dur », end = à enregistrer, closed = rien à enregistrer */
  status: 'run' | 'feedback' | 'end' | 'closed'
  final: Kind | null
  quit: boolean
}

export type Effect =
  | { t: 'say'; text: string }
  | { t: 'beep'; f: number; d: number }
  | { t: 'hush' }
  /** l'exo vient d'être découvert : à enregistrer dans l'état */
  | { t: 'seen'; id: string }

export type Action =
  | { type: 'tick' }
  | { type: 'skip' }
  | { type: 'add' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'inc' }
  | { type: 'dec' }
  | { type: 'done' }
  | { type: 'go' }
  | { type: 'letgo' }
  | { type: 'understood' }
  | { type: 'choose'; choice: 'full' | 'mini' | 'stop' }
  | { type: 'quit' }
  | { type: 'pain' }

export const isHold = (s: Step | undefined) => !!s && s.k === 'set' && X[s.id].t === 's'

export const logKey = (s: { id: string; main: boolean }) => s.id + (s.main ? '' : 'v')

/** Prochaine étape d'effort (pour l'aperçu pendant le repos). */
export function nextWork(steps: Step[], i: number) {
  for (let j = i + 1; j < steps.length; j++) {
    const s = steps[j]
    if (s.k === 'set' || s.k === 'fin' || s.k === 'warm') return s
  }
  return null
}

export const spoken = (s: Step) =>
  s.k === 'set'
    ? `${X[s.id].n}, ${spokenT(s.id, s.tgt)}`
    : s.k === 'fin'
      ? `${s.n}, 30 secondes`
      : s.k === 'warm'
        ? s.n
        : ''

/** Temps restant en secondes (avec décimales). */
export const remaining = (p: PlayerState) =>
  p.timer ? Math.max(0, (p.timer.paused ? p.timer.rem : p.timer.end - p.now) / 1000) : 0

export const progressPct = (p: PlayerState) => Math.round((p.i / Math.max(1, p.steps.length)) * 100)

/** Un chrono tourne (ou est en pause) à cette étape. */
export const isTimed = (p: PlayerState) => !!p.timer

/** Exercice de l'étape en cours (pour « Revoir le mouvement »). */
export const currentMove = (p: PlayerState): string | null => {
  const s = p.steps[p.i]
  return s && (s.k === 'set' || s.k === 'warm' || s.k === 'fin') ? s.id : null
}

// ---------- démarrage

/** Lance la séance après « Je suis prêt » : décompte 5-4-3-2-1, puis le premier mouvement. */
export function startPlayer(
  s: State,
  kind: PlayerKind,
  now: number,
): { ps: PlayerState; fx: Effect[] } {
  const { plan: p, steps } = buildSteps(s, kind)
  const ps: PlayerState = {
    kind,
    plan: p,
    steps,
    i: 0,
    phase: null,
    side: 1,
    sides: 1,
    held: [],
    h0: 0,
    val: 0,
    timer: null,
    lastBeep: null,
    said: false,
    log: {},
    sets: 0,
    t0: now,
    now,
    j2: kind === 'just2',
    pausedAll: false,
    discovered: [],
    status: 'run',
    final: null,
    quit: false,
  }
  const m = new Machine(ps, now, s)
  m.intro()
  return { ps: m.d, fx: m.fx }
}

export function reduce(
  ps: PlayerState,
  a: Action,
  now: number,
  s: State,
): { ps: PlayerState; fx: Effect[] } {
  const m = new Machine(structuredClone(ps), now, s)
  m.d.now = now
  m.act(a)
  return { ps: m.d, fx: m.fx }
}

/** Petite classe interne : modifie une copie (d) et collecte les effets. */
class Machine {
  fx: Effect[] = []
  d: PlayerState
  now: number
  ctx: State
  constructor(d: PlayerState, now: number, ctx: State) {
    this.d = d
    this.now = now
    this.ctx = ctx
  }

  get auto() {
    return this.ctx.autoChain === true
  }
  say(text: string) {
    this.fx.push({ t: 'say', text })
  }
  beep(f: number, d: number) {
    this.fx.push({ t: 'beep', f, d })
  }
  get step() {
    return this.d.steps[this.d.i]
  }

  startT(sec: number) {
    this.d.timer = { end: this.now + sec * 1000, dur: sec, paused: false, rem: 0 }
    this.d.lastBeep = null
  }
  stopT() {
    this.d.timer = null
  }

  intro() {
    this.d.phase = 'intro'
    this.startT(INTRO)
  }

  act(a: Action) {
    const d = this.d
    if (d.status !== 'run') return
    const s = this.step
    switch (a.type) {
      case 'tick':
        return this.tick()
      case 'skip':
        if (d.phase === 'intro') return this.go(0, true)
        if (d.phase === 'discover') return this.understood()
        if (d.phase === 'count') return this.countEnd()
        if (s?.k === 'set' && (d.phase === 'ready' || d.phase === 'switch')) return this.holdGo()
        return this.next()
      case 'add':
        if (!d.timer) return
        if (d.timer.paused) d.timer.rem += 15000
        else d.timer.end += 15000
        d.timer.dur += 15
        return
      case 'pause':
        d.pausedAll = true
        if (d.timer && !d.timer.paused) {
          d.timer.rem = d.timer.end - this.now
          d.timer.paused = true
        }
        this.fx.push({ t: 'hush' })
        return
      case 'resume':
        d.pausedAll = false
        if (d.timer && d.timer.paused) {
          d.timer.end = this.now + d.timer.rem
          d.timer.paused = false
        }
        return
      case 'inc':
      case 'dec': {
        if (s?.k !== 'set') return
        const stepV = X[s.id].t === 's' ? 5 : 1
        d.val = Math.max(0, d.val + (a.type === 'inc' ? stepV : -stepV))
        return
      }
      case 'done':
        if (s?.k !== 'set' || d.phase === 'discover') return
        if (isHold(s) && d.phase !== 'adjust') return
        this.logSet(s, d.val)
        this.beep(880, 0.15)
        return this.next()
      case 'go':
        if (d.phase === 'intro') return this.go(0, true)
        if (d.phase === 'wait') return this.startCount()
        if (d.phase === 'count') return this.countEnd()
        if (d.phase === 'ready' || d.phase === 'switch') return this.holdGo()
        return
      case 'understood':
        if (d.phase === 'discover') return this.understood()
        return
      case 'letgo':
        if (d.phase === 'hold') return this.holdEnd(true)
        return
      case 'choose':
        if (s?.k !== 'choice') return
        if (a.choice === 'stop') {
          d.kind = 'just2'
          return this.finish(false)
        }
        d.kind = a.choice
        d.plan = plan(this.ctx, a.choice)
        d.steps = d.steps.slice(0, d.i).concat(mainSteps(d.plan, this.ctx))
        return this.go(d.i)
      case 'quit':
        return this.finish(true)
      case 'pain':
        return this.pain()
    }
  }

  tick() {
    const d = this.d
    const t = d.timer
    if (!t || t.paused || d.pausedAll) return
    const rem = Math.max(0, (t.end - this.now) / 1000)
    const sec = Math.ceil(rem)
    const countdown = d.phase === 'intro' || d.phase === 'count'
    if (countdown) {
      // décompte : un bip et le chiffre dit à voix haute à chaque seconde
      if (sec > 0 && d.lastBeep !== sec) {
        d.lastBeep = sec
        this.beep(660, 0.12)
        this.say(String(sec))
      }
    } else if (sec <= 3 && sec > 0 && d.lastBeep !== sec) {
      d.lastBeep = sec
      this.beep(660, 0.12)
    }
    const s = this.step
    if (!d.said && s && !countdown) {
      if (s.k === 'fin' && sec === 10) {
        d.said = true
        this.say('Encore 10 secondes !')
      } else if (s.k === 'rest' && sec === 6 && s.dur > 8) {
        d.said = true
        this.say('Prépare-toi.')
      } else if (s.k === 'set' && d.phase === 'hold' && sec === 10 && s.tgt >= 20) {
        d.said = true
        this.say('Encore 10 secondes.')
      }
    }
    if (rem <= 0) {
      this.stopT()
      this.beep(990, 0.4)
      this.onEnd()
    }
  }

  onEnd() {
    const d = this.d
    const s = this.step
    if (d.phase === 'intro') return this.go(0, true)
    if (d.phase === 'count') return this.countEnd()
    if (!s) return
    if (s.k === 'warm' || s.k === 'fin' || s.k === 'rest') return this.next()
    if (s.k === 'set') {
      if (d.phase === 'ready' || d.phase === 'switch') return this.holdGo()
      if (d.phase === 'hold') return this.holdEnd(false)
    }
  }

  next() {
    this.go(this.d.i + 1)
  }

  /** Va à l'étape i. `force` : on démarre sans attendre « Go » (juste après le décompte de départ). */
  go(i: number, force = false) {
    const d = this.d
    this.stopT()
    d.i = i
    d.phase = null
    d.said = false
    const s = d.steps[i]
    if (!s) return this.finish(false)
    if (s.k === 'set') {
      d.val = s.tgt
      if (!this.ctx.seen?.[s.id] && !d.discovered.includes(s.id)) {
        d.phase = 'discover'
        this.say(`Nouvel exercice : ${X[s.id].n}. Regarde bien la démo.`)
        return
      }
    }
    this.enter(force)
  }

  /** Démarre l'étape en cours (après l'éventuel écran Découverte). */
  enter(force: boolean) {
    const d = this.d
    const s = this.step
    if (!s) return
    if (isHold(s)) return this.holdStart(force)
    if (s.k === 'warm' || s.k === 'fin') {
      if (this.auto || force) return this.startMove(true)
      d.phase = 'wait'
      this.say(
        s.k === 'warm'
          ? `${s.n}. Touche Go quand tu es prêt.`
          : `Défi final, ${s.i} sur ${s.of} : ${s.n}. Touche Go quand tu es prêt.`,
      )
    } else if (s.k === 'rest') {
      const nx = nextWork(d.steps, d.i)
      this.say(`Repos, ${s.dur} secondes.${nx ? ` Ensuite : ${spoken(nx)}.` : ''}`)
      this.startT(s.dur)
    } else if (s.k === 'set') {
      this.say(`${X[s.id].n}. Série ${s.set} sur ${s.of}. ${spokenT(s.id, s.tgt)}.`)
    } else if (s.k === 'choice') {
      this.say('Deux minutes faites. Bravo, le plus dur c’est fait. Tu continues ?')
    }
  }

  /** Lance le chrono d'un échauffement ou du défi cardio. */
  startMove(announce: boolean) {
    const d = this.d
    const s = this.step
    if (s?.k !== 'warm' && s?.k !== 'fin') return
    d.phase = null
    if (!announce) this.say('Go !')
    else if (s.k === 'warm') this.say(`${s.n}. ${s.dur} secondes.`)
    else this.say(`Défi final, ${s.i} sur ${s.of} : ${s.n}. 30 secondes à fond !`)
    this.startT(s.dur)
  }

  startCount() {
    this.d.phase = 'count'
    this.startT(COUNT)
  }

  countEnd() {
    const s = this.step
    this.stopT()
    if (s?.k === 'warm' || s?.k === 'fin') return this.startMove(false)
    if (isHold(s)) return this.holdGo()
  }

  understood() {
    const d = this.d
    const s = this.step
    if (s?.k !== 'set') return
    if (!d.discovered.includes(s.id)) d.discovered.push(s.id)
    this.fx.push({ t: 'seen', id: s.id })
    d.phase = null
    this.enter(false)
  }

  holdStart(force: boolean) {
    const d = this.d
    const s = this.step
    if (s?.k !== 'set') return
    const x = X[s.id]
    d.sides = x.u ? 2 : 1
    d.side = 1
    d.held = []
    if (force) return this.holdGo()
    const intro = `${x.n}. Série ${s.set} sur ${s.of}. ${spokenT(s.id, s.tgt)}.`
    if (this.auto) {
      d.phase = 'ready'
      this.say(`${intro} Mets-toi en position.`)
      this.startT(HOLD_READY)
    } else {
      d.phase = 'wait'
      this.say(`${intro} Mets-toi en position, puis touche Go.`)
    }
  }

  holdGo() {
    const d = this.d
    const s = this.step
    if (s?.k !== 'set') return
    d.phase = 'hold'
    d.h0 = this.now
    d.said = false
    this.say(d.sides === 2 ? (d.side === 1 ? 'Premier côté. Go !' : 'Deuxième côté. Go !') : 'Go !')
    this.startT(s.tgt)
  }

  holdEnd(early: boolean) {
    const d = this.d
    const s = this.step
    if (s?.k !== 'set') return
    const held = early ? Math.max(0, Math.round((this.now - d.h0) / 1000)) : s.tgt
    this.stopT()
    d.held.push(held)
    if (d.side < d.sides) {
      d.side++
      if (this.auto) {
        d.phase = 'switch'
        this.say('Change de côté.')
        this.startT(HOLD_SWITCH)
      } else {
        d.phase = 'wait'
        this.say('Change de côté. Touche Go quand tu es prêt.')
      }
    } else {
      d.phase = 'adjust'
      d.val = Math.min(...d.held)
      this.say(early ? 'Pas grave. Ajuste ton temps.' : 'Stop ! Bien tenu.')
    }
  }

  logSet(s: Extract<Step, { k: 'set' }>, v: number) {
    const k = logKey(s)
    const e = (this.d.log[k] ??= { c: s.c, id: s.id, m: s.main ? 1 : 0, t: s.tgt, v: [] })
    e.v.push(Math.max(0, v))
    this.d.sets++
  }

  /** Douleur dans une articulation : on arrête cet exercice pour aujourd'hui. */
  pain() {
    const d = this.d
    const s = this.step
    if (s?.k !== 'set') return
    this.stopT()
    d.pausedAll = false
    const k = logKey(s)
    const e = (d.log[k] ??= { c: s.c, id: s.id, m: s.main ? 1 : 0, t: s.tgt, v: [] })
    e.pain = 1
    const same = (x: Step | undefined) => x?.k === 'set' && logKey(x) === k
    const out: Step[] = d.steps.slice(0, d.i)
    const rest = d.steps.slice(d.i + 1)
    for (let j = 0; j < rest.length; j++) {
      const x = rest[j]
      if (!same(x)) {
        out.push(x)
        continue
      }
      const after = rest[j + 1]
      if (after?.k === 'rest' && !after.big)
        j++ // on saute aussi le petit repos qui suit
      else if (
        out.length > d.i &&
        out[out.length - 1].k === 'rest' &&
        !(out[out.length - 1] as { big?: boolean }).big
      )
        out.pop() // sinon le petit repos d'avant
    }
    // l'étape en cours disparaît aussi : on continue directement après
    d.steps = out
    this.say(
      'OK, on arrête cet exercice pour aujourd’hui. Si la douleur continue, parles-en à un adulte.',
    )
    // évite deux repos d'affilée ou un repos en premier
    while (d.steps[d.i]?.k === 'rest' && d.steps[d.i + 1]?.k === 'rest') d.steps.splice(d.i, 1)
    this.go(d.i)
  }

  finish(quit: boolean) {
    const d = this.d
    this.stopT()
    d.pausedAll = false
    let kind: Kind | null = d.kind === 'just2' ? 'warm' : d.kind
    if (quit) kind = d.sets >= 4 ? 'mini' : d.sets > 0 || d.i > 0 ? 'warm' : null
    d.quit = quit
    d.final = kind
    if (!kind) {
      d.status = 'closed'
      this.fx.push({ t: 'hush' })
      return
    }
    if (kind === 'full') {
      d.status = 'feedback'
      this.say('Séance terminée ! Bravo. C’était comment ?')
    } else d.status = 'end'
  }
}

/** Journal de la séance, dans l'ordre. */
export const logs = (p: PlayerState) => Object.values(p.log)

/** Message du bouton « Quitter ». */
export const quitMessage = (p: PlayerState) =>
  p.sets >= 4
    ? 'Ce que tu as fait compte comme une mini-séance : la chaîne continue.'
    : p.sets > 0 || p.i > 0
      ? 'Tu as déjà commencé : ça compte un peu pour ta régularité.'
      : 'Rien n’a été fait pour l’instant.'
