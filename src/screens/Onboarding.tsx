import { useState, type ReactNode } from 'react'
import { DAYS, EQN, EQUIPS, GOALS, type Equip, type GoalId } from '../data/exercises'
import { finishOnboarding, type OnboardingForm } from '../logic/actions'
import { ImportDialog } from '../components/ImportDialog'
import { TestForm } from '../components/TestForm'
import { emptyTest, readTest, type TestDraft } from '../components/testDraft'
import { Chips } from '../components/ui'
import { useStore } from '../store/store'

export function EquipPicker({
  value,
  onChange,
}: {
  value: Equip[]
  onChange: (v: Equip[]) => void
}) {
  return (
    <>
      <Chips
        label="Matériel"
        options={EQUIPS.map((k) => [k, EQN[k]] as [Equip, string])}
        value={value}
        onChange={(v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])}
      />
      <p className="mut" style={{ marginTop: 10 }}>
        Le sol, un mur et un lit, tout le monde en a : c’est déjà compté. Sans rien d’autre, tout le
        programme marche.
      </p>
    </>
  )
}

export function RhythmFields({
  form,
  set,
}: {
  form: Pick<OnboardingForm, 'days' | 'dur' | 'time'>
  set: (p: Partial<OnboardingForm>) => void
}) {
  return (
    <>
      <div className="fld">
        <span className="lbl">Quels jours ?</span>
        <Chips
          className="days"
          label="Jours d’entraînement"
          options={DAYS.map((d, i) => [i, d] as [number, string])}
          value={form.days}
          onChange={(d) =>
            set({
              days: form.days.includes(d)
                ? form.days.filter((x) => x !== d)
                : [...form.days, d].sort((a, b) => a - b),
            })
          }
        />
        <small className="mut">
          Conseil : 3 jours, avec un jour de repos entre deux (lundi, mercredi, vendredi par
          exemple).
        </small>
      </div>
      <div className="fld">
        <span className="lbl">Combien de temps par séance ?</span>
        <Chips
          label="Durée"
          options={[
            [10, '10 min'],
            [15, '15 min'],
            [20, '20 min'],
            [30, '30 min'],
          ]}
          value={form.dur}
          onChange={(d) => set({ dur: d })}
        />
        <small className="mut">15 minutes suffisent largement pour progresser.</small>
      </div>
      <div className="fld">
        <label htmlFor="f-time">À quelle heure ?</label>
        <input
          id="f-time"
          type="time"
          value={form.time}
          style={{ maxWidth: 180 }}
          onChange={(e) => set({ time: e.target.value })}
        />
        <small className="mut">
          Choisis un moment fixe, par exemple juste en rentrant des cours, avant de t’asseoir.
        </small>
      </div>
    </>
  )
}

export function GoalPicker({ value, onChange }: { value: GoalId; onChange: (g: GoalId) => void }) {
  return (
    <div className="opts" role="group" aria-label="Objectif">
      {(Object.keys(GOALS) as GoalId[]).map((k) => (
        <button
          type="button"
          key={k}
          className="opt"
          aria-pressed={value === k}
          onClick={() => onChange(k)}
        >
          <b>{GOALS[k].n}</b>
          <span>{GOALS[k].d}</span>
        </button>
      ))}
    </div>
  )
}

function Head({ step, title, sub }: { step: number; title: string; sub: ReactNode }) {
  return (
    <section className="band hot">
      <div className="narrow">
        {step > 0 && <p className="steps">Étape {step} sur 4</p>}
        <h1 style={{ fontSize: 'clamp(44px, 12vw, 72px)', marginTop: 6 }}>{title}</h1>
        <p style={{ fontSize: 18, fontWeight: 500, marginTop: 10, maxWidth: '56ch' }}>{sub}</p>
      </div>
    </section>
  )
}

/** Création du profil en 4 étapes + test de départ (V1 : viewOB). */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const { update, startDemo } = useStore()
  const [step, setStep] = useState(0)
  const [err, setErr] = useState('')
  const [importing, setImporting] = useState(false)
  const [form, setForm] = useState<OnboardingForm>({
    name: '',
    equip: [],
    days: [0, 2, 4],
    dur: 15,
    goal: 'muscle',
    time: '17:30',
  })
  const [test, setTest] = useState<TestDraft>(emptyTest)
  const set = (p: Partial<OnboardingForm>) => setForm((f) => ({ ...f, ...p }))
  const go = (n: number) => {
    setErr('')
    setStep(n)
    window.scrollTo(0, 0)
  }
  const finish = (withTest: boolean) => {
    const t = withTest ? readTest(test) : null
    if (withTest && !t) {
      setErr('Remplis au moins un test, ou choisis « Passer ».')
      return
    }
    update((s) => finishOnboarding(s, form, t))
    onDone()
    window.scrollTo(0, 0)
  }
  const nav = (next: () => void, label: string, extra?: ReactNode) => (
    <>
      <div className="row" style={{ marginTop: 26 }}>
        {step > 0 && (
          <button className="btn" onClick={() => go(step - 1)}>
            Retour
          </button>
        )}
        <button className="btn ink big" onClick={next}>
          {label}
        </button>
        {extra}
      </div>
      <p className="err" role="alert">
        {err}
      </p>
    </>
  )

  if (step === 0)
    return (
      <>
        <Head
          step={0}
          title="Zéro Flemme"
          sub="Ton coach muscu à la maison. Un programme qui s’adapte à toi, des séances guidées de A à Z (temps de repos, chrono, voix) et un système anti-flemme pour tenir sur la durée."
        />
        <section className="band">
          <div className="narrow">
            <div className="fld">
              <label htmlFor="f-name">Comment on t’appelle ?</label>
              <input
                id="f-name"
                type="text"
                maxLength={24}
                autoComplete="nickname"
                value={form.name}
                placeholder="Ton prénom ou pseudo"
                onChange={(e) => set({ name: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && go(1)}
              />
            </div>
            {nav(() => go(1), 'Créer mon profil')}
            <div className="row" style={{ marginTop: 6 }}>
              <button className="btn" onClick={startDemo}>
                Voir une démo d’abord
              </button>
              <button className="btn" onClick={() => setImporting(true)}>
                J’ai des données de la V1
              </button>
            </div>
          </div>
        </section>
        {importing && <ImportDialog onClose={() => setImporting(false)} />}
      </>
    )
  if (step === 1)
    return (
      <>
        <Head
          step={1}
          title="Ton matériel"
          sub="Coche ce que tu as à la maison. Plus tu as de choses, plus il y a d’exercices à débloquer."
        />
        <section className="band">
          <div className="narrow">
            <EquipPicker value={form.equip} onChange={(equip) => set({ equip })} />
            {nav(() => go(2), 'Suivant')}
          </div>
        </section>
      </>
    )
  if (step === 2)
    return (
      <>
        <Head
          step={2}
          title="Ton rythme"
          sub="Mieux vaut court et régulier que long et abandonné."
        />
        <section className="band">
          <div className="narrow">
            <RhythmFields form={form} set={set} />
            {nav(() => (form.days.length ? go(3) : setErr('Choisis au moins un jour.')), 'Suivant')}
          </div>
        </section>
      </>
    )
  if (step === 3)
    return (
      <>
        <Head
          step={3}
          title="Ton objectif"
          sub="Ça règle le nombre de répétitions et les temps de repos."
        />
        <section className="band">
          <div className="narrow">
            <GoalPicker value={form.goal} onChange={(goal) => set({ goal })} />
            {nav(() => go(4), 'Suivant')}
          </div>
        </section>
      </>
    )
  return (
    <>
      <Head
        step={4}
        title="Test de départ"
        sub="5 minutes pour trouver ton vrai niveau. Pas de triche : c’est pour toi."
      />
      <section className="band">
        <div className="narrow">
          <TestForm equip={form.equip} value={test} onChange={setTest} />
          {nav(
            () => finish(true),
            'Valider mon test',
            <button className="btn" onClick={() => finish(false)}>
              Passer, je commence facile
            </button>,
          )}
        </div>
      </section>
    </>
  )
}
