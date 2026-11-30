/** @jsxImportSource preact */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ContactStep, FormFlow, OptionalStep, PostalStep, Step } from '../forms/types.ts';
import { track, trackingParams } from '../lib/client/track.ts';
import { ICONS, OPTION_ICONS } from '../lib/icons.ts';


interface Props {
  flow: FormFlow;
  consent: { texte: string; lien: string; version: string };
  landingSlug: string;
  landingVersion: string;
  variant: string | null;
  emailObligatoire: boolean;
  zonePatterns: string[];
}

interface Contact {
  prenom: string;
  nom: string;
  telephone: string;
  email: string;
  creneau: string;
}

interface Saved {
  index: number;
  answers: Record<string, string>;
  commune: string;
  log: { step: number; id: string; value: string; at: string }[];
  startedAt: number;
}

const PHONE_RE = /^(?:(?:\+|00)33[\s.-]?|0)[1-9](?:[\s.-]?\d{2}){4}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function inZone(cp: string, patterns: string[]): boolean {
  return /^\d{5}$/.test(cp) && patterns.some((p) => (p.endsWith('*') ? cp.startsWith(p.slice(0, -1)) : cp === p));
}

function load(key: string): Saved | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function save(key: string, s: Saved) {
  try {
    sessionStorage.setItem(key, JSON.stringify(s));
  } catch {
    /* navigation privée : on continue sans sauvegarde */
  }
}

export default function LeadForm(props: Props) {
  const { flow } = props;
  const storageKey = `lf:${flow.id}:${props.landingSlug}`;
  const steps = flow.steps;

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [commune, setCommune] = useState('');
  const [log, setLog] = useState<Saved['log']>([]);
  const [startedAt, setStartedAt] = useState(0);
  const [exit, setExit] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    const s = load(storageKey);
    if (s && s.index > 0 && s.index < steps.length) {
      setIndex(s.index);
      setAnswers(s.answers);
      setCommune(s.commune);
      setLog(s.log);
      setStartedAt(s.startedAt);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    save(storageKey, { index, answers, commune, log, startedAt });
  }, [index, answers, commune, log, startedAt, hydrated]);

  // Après un changement d'écran, le focus va sur la question (lecteurs d'écran, clavier).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [index, exit]);

  const step = steps[index]!;

  function record(stepId: string, value: string) {
    const now = Date.now();
    if (!startedAt) {
      setStartedAt(now);
      track('form_start', { landing: props.landingSlug, variant: props.variant });
    }
    setLog((l) => [...l.filter((e) => e.id !== stepId), { step: index + 1, id: stepId, value, at: new Date(now).toISOString() }]);
    track('form_step', { landing: props.landingSlug, variant: props.variant, step: index + 1, value: `${stepId}:${value}` });
  }

  function next() {
    setIndex((i) => Math.min(i + 1, steps.length - 1));
  }

  function back() {
    if (exit) setExit(null);
    else setIndex((i) => Math.max(i - 1, 0));
  }

  function choose(stepId: string, value: string, exitId?: string) {
    setAnswers((a) => ({ ...a, [stepId]: value }));
    record(stepId, value);
    if (exitId) {
      setExit(exitId);
      track(`exit_${exitId}`, { landing: props.landingSlug, variant: props.variant, step: index + 1 });
      return;
    }
    next();
  }

  const done = index + (exit ? 1 : 0);
  const progress = Math.round((done / steps.length) * 100);
  // Étapes vues par le visiteur (questions regroupées) : position de la question courante dans son étape.
  const etapes = flow.etapes ?? steps.map((x) => ({ titre: '', steps: [x.id] }));
  const etapeCourante = Math.max(0, etapes.findIndex((e) => e.steps.includes(step.id)));

  return (
    <div class="lf" id="demande">
      <p class="lf__tag">
        <span aria-hidden="true">✓</span> Gratuit et sans engagement · {etapes.length} étapes rapides
      </p>
      <div class="lf__top">
        {index > 0 || exit ? (
          <button type="button" class="lf__back" onClick={back} aria-label="Retour">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        ) : (
          <span class="lf__back lf__back--vide" aria-hidden="true" />
        )}
        <div
          class="lf__seg"
          role="progressbar"
          aria-label="Progression de la demande"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          {etapes.map((e, n) => (
            <span class={n < etapeCourante || (n === etapeCourante && exit) ? 'lf__etape is-done' : 'lf__etape'}>
              {n === etapeCourante && !exit &&
                e.steps.map((id) => {
                  const k = steps.findIndex((x) => x.id === id);
                  return <i class={k < index ? 'is-done' : k === index ? 'is-current' : ''} />;
                })}
            </span>
          ))}
        </div>
        <span class="lf__count">
          Étape {Math.min(etapeCourante + 1, etapes.length)} sur {etapes.length}
        </span>
      </div>
      {!exit && etapes[etapeCourante]?.titre && <p class="lf__phase">{etapes[etapeCourante]!.titre}</p>}
      <div class="lf__body">
      {exit ? (
        <ExitScreen flow={flow} exitId={exit} headingRef={headingRef} />
      ) : step.type === 'choice' ? (
        <fieldset class="lf__step">
          <legend class="lf__legend">
            <h2 class="lf__q" tabIndex={-1} ref={headingRef}>
              {step.question}
            </h2>
          </legend>
          {step.aide && <p class="lf__aide">{step.aide}</p>}
          <div class="lf__choices">
            {step.options.map((o) => {
              const icon = OPTION_ICONS[o.value];
              const selected = answers[step.id] === o.value;
              return (
                <button
                  type="button"
                  class={`lf__choice${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => choose(step.id, o.value, o.exit)}
                >
                  {icon && (
                    <span class="lf__ico">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[icon] }} />
                    </span>
                  )}
                  <span class="lf__txt">
                    <span class="lf__label">{o.label}</span>
                    {o.description && <span class="lf__desc">{o.description}</span>}
                  </span>
                  <span class="lf__radio" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          {index === 0 && <p class="lf__rassure">Vos réponses servent uniquement à préparer le rappel. Elles ne sont jamais revendues.</p>}
        </fieldset>
      ) : step.type === 'postal' ? (
        <PostalScreen
          step={step}
          headingRef={headingRef}
          initial={answers[step.id] ?? ''}
          initialCommune={commune}
          zonePatterns={props.zonePatterns}
          onDone={(cp, c) => {
            setAnswers((a) => ({ ...a, [step.id]: cp }));
            setCommune(c);
            record(step.id, inZone(cp, props.zonePatterns) ? 'zone' : 'hors_zone');
            next();
          }}
        />
      ) : step.type === 'optional' ? (
        <OptionalScreen
          step={step}
          headingRef={headingRef}
          answers={answers}
          onDone={(vals) => {
            setAnswers((a) => ({ ...a, ...vals }));
            record(step.id, Object.keys(vals).length ? 'renseigne' : 'passe');
            next();
          }}
        />
      ) : (
        <ContactScreen
          step={step}
          {...props}
          headingRef={headingRef}
          answers={answers}
          commune={commune}
          log={log}
          startedAt={startedAt}
          onSubmitted={() => {
            try {
              sessionStorage.removeItem(storageKey);
            } catch {
              /* rien */
            }
          }}
          record={record}
        />
      )}
      </div>
    </div>
  );
}

type HeadingRef = { current: HTMLHeadingElement | null };

function ExitScreen({ flow, exitId, headingRef }: { flow: FormFlow; exitId: string; headingRef: HeadingRef }) {
  const e = flow.exits[exitId];
  return (
    <div class="lf__step lf__exit">
      <h2 class="lf__q" tabIndex={-1} ref={headingRef}>
        {e?.titre ?? 'Merci'}
      </h2>
      <p>{e?.texte}</p>
      <p>
        <a class="btn btn--ghost" href="https://www.france-renov.gouv.fr" rel="noopener" target="_blank">
          Aller sur france-renov.gouv.fr
        </a>
      </p>
    </div>
  );
}

function PostalScreen(p: {
  step: PostalStep;
  headingRef: HeadingRef;
  initial: string;
  initialCommune: string;
  zonePatterns: string[];
  onDone: (cp: string, commune: string) => void;
}) {
  const [cp, setCp] = useState(p.initial);
  const [communes, setCommunes] = useState<string[]>(p.initialCommune ? [p.initialCommune] : []);
  const [commune, setCommune] = useState(p.initialCommune);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!/^\d{5}$/.test(cp)) {
      setCommunes([]);
      setCommune('');
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetch(`https://geo.api.gouv.fr/communes?codePostal=${cp}&fields=nom&format=json`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((list: { nom: string }[]) => {
        const noms = [...new Set(list.map((c) => c.nom))].sort((a, b) => a.localeCompare(b, 'fr'));
        setCommunes(noms);
        setCommune((c) => (noms.includes(c) ? c : noms.length === 1 ? noms[0]! : ''));
      })
      .catch(() => setCommunes([]))
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [cp]);

  const valid = /^\d{5}$/.test(cp);
  const horsZone = valid && !inZone(cp, p.zonePatterns);

  return (
    <form
      class="lf__step"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return setError('Indiquez un code postal à 5 chiffres.');
        if (communes.length > 1 && !commune) return setError('Choisissez votre commune.');
        p.onDone(cp, commune);
      }}
    >
      <h2 class="lf__q" tabIndex={-1} ref={p.headingRef}>
        <label for="lf-cp">{p.step.question}</label>
      </h2>
      <input
        id="lf-cp"
        class="lf__input lf__input--cp"
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={5}
        pattern="[0-9]{5}"
        placeholder="59000"
        value={cp}
        aria-invalid={!!error}
        aria-describedby={error ? 'lf-cp-err' : undefined}
        onInput={(e) => {
          setError('');
          setCp((e.currentTarget as HTMLInputElement).value.replace(/\D/g, '').slice(0, 5));
        }}
      />
      {loading && <p class="lf__hint">Recherche de la commune…</p>}
      {communes.length > 1 && (
        <div class="lf__field">
          <label for="lf-commune">Votre commune</label>
          <select id="lf-commune" class="lf__input" value={commune} onChange={(e) => setCommune((e.currentTarget as HTMLSelectElement).value)}>
            <option value="">Choisir…</option>
            {communes.map((c) => (
              <option value={c}>{c}</option>
            ))}
          </select>
        </div>
      )}
      {communes.length === 1 && <p class="lf__hint">Commune : {communes[0]}</p>}
      {horsZone && (
        <p class="lf__hint">Votre commune est en dehors de notre secteur habituel. Vous pouvez continuer : nous vous dirons ce qui est possible.</p>
      )}
      {error && (
        <p class="lf__err" id="lf-cp-err" role="alert">
          {error}
        </p>
      )}
      <button class="btn btn--primary lf__next" type="submit">
        Continuer
      </button>
    </form>
  );
}

function OptionalScreen(p: {
  step: OptionalStep;
  headingRef: HeadingRef;
  answers: Record<string, string>;
  onDone: (vals: Record<string, string>) => void;
}) {
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(p.step.fields.filter((f) => p.answers[f.id]).map((f) => [f.id, p.answers[f.id]!])),
  );
  return (
    <form
      class="lf__step"
      onSubmit={(e) => {
        e.preventDefault();
        p.onDone(vals);
      }}
    >
      <h2 class="lf__q" tabIndex={-1} ref={p.headingRef}>
        {p.step.question}
      </h2>
      {p.step.aide && <p class="lf__hint">{p.step.aide}</p>}
      {p.step.fields.map((f) => (
        <div class="lf__field">
          <label for={`lf-${f.id}`}>{f.label}</label>
          <select
            id={`lf-${f.id}`}
            class="lf__input"
            value={vals[f.id] ?? ''}
            onChange={(e) => {
              const v = (e.currentTarget as HTMLSelectElement).value;
              setVals((x) => {
                const n = { ...x };
                if (v) n[f.id] = v;
                else delete n[f.id];
                return n;
              });
            }}
          >
            <option value="">Choisir…</option>
            {f.options.map((o) => (
              <option value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      ))}
      <button class="btn btn--primary lf__next" type="submit">
        Continuer
      </button>
      <button class="lf__skip" type="button" onClick={() => p.onDone({})}>
        Passer cette question
      </button>
    </form>
  );
}

function ContactScreen(
  p: Props & {
    step: ContactStep;
    headingRef: HeadingRef;
    answers: Record<string, string>;
    commune: string;
    log: Saved['log'];
    startedAt: number;
    onSubmitted: () => void;
    record: (id: string, value: string) => void;
  },
) {
  const [c, setC] = useState<Contact>({ prenom: '', nom: '', telephone: '', email: '', creneau: '' });
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const set = (k: keyof Contact) => (e: Event) => {
    const v = (e.currentTarget as HTMLInputElement).value;
    setC((x) => ({ ...x, [k]: v }));
    setErrors(({ [k]: _, ...rest }) => rest);
  };

  function check(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!c.prenom.trim()) e['prenom'] = 'Indiquez votre prénom.';
    if (!c.nom.trim()) e['nom'] = 'Indiquez votre nom.';
    if (!PHONE_RE.test(c.telephone.trim())) e['telephone'] = 'Indiquez un numéro français, par exemple 06 12 34 56 78.';
    if (c.email.trim() && !EMAIL_RE.test(c.email.trim())) e['email'] = 'Adresse email invalide.';
    if (!c.email.trim() && p.emailObligatoire) e['email'] = 'Indiquez votre email.';
    if (!c.creneau) e['creneau'] = 'Choisissez un créneau.';
    if (!consent) e['consent'] = 'Cochez la case pour demander à être rappelé(e).';
    return e;
  }

  async function submit(ev: Event) {
    ev.preventDefault();
    const e = check();
    setErrors(e);
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0];
      document.getElementById(`lf-${first}`)?.focus();
      return;
    }
    setStatus('sending');
    setMessage('');
    const at = new Date().toISOString();
    const steps = [...p.log.filter((x) => x.id !== p.step.id), { step: p.flow.steps.length, id: p.step.id, value: 'envoye', at }];
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          flow: p.flow.id,
          landing_slug: p.landingSlug,
          landing_version: p.landingVersion,
          variant: p.variant,
          page_url: location.href.split('#')[0],
          answers: p.answers,
          commune: p.commune || null,
          contact: c,
          consent: { checked: consent, version: p.consent.version },
          steps,
          started_at: p.startedAt,
          website,
          tracking: trackingParams(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { errors?: Record<string, string>; message?: string };
      if (res.ok) {
        p.record(p.step.id, 'envoye');
        track('form_submit', { landing: p.landingSlug, variant: p.variant });
        try {
          sessionStorage.setItem('lf:merci', JSON.stringify({ prenom: c.prenom.trim(), niche: p.flow.niche }));
        } catch {
          /* rien */
        }
        p.onSubmitted();
        location.assign('/merci');
        return;
      }
      setStatus('error');
      if (data.errors) setErrors(data.errors);
      setMessage(data.message ?? 'Une erreur est survenue. Réessayez dans un instant.');
    } catch {
      setStatus('error');
      setMessage('Connexion impossible. Vérifiez votre réseau et réessayez.');
    }
  }

  const err = (k: string) =>
    errors[k] ? (
      <p class="lf__err" id={`lf-${k}-err`}>
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: string) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `lf-${k}-err` : undefined });
  const [avant, apres] = p.consent.texte.split(p.consent.lien);

  return (
    <form class="lf__step" noValidate onSubmit={submit}>
      <h2 class="lf__q" tabIndex={-1} ref={p.headingRef}>
        {p.step.question}
      </h2>
      <div class="lf__row">
        <div class="lf__field">
          <label for="lf-prenom">Prénom</label>
          <input id="lf-prenom" class="lf__input" autoComplete="given-name" value={c.prenom} onInput={set('prenom')} {...aria('prenom')} />
          {err('prenom')}
        </div>
        <div class="lf__field">
          <label for="lf-nom">Nom</label>
          <input id="lf-nom" class="lf__input" autoComplete="family-name" value={c.nom} onInput={set('nom')} {...aria('nom')} />
          {err('nom')}
        </div>
      </div>
      <div class="lf__field">
        <label for="lf-telephone">Téléphone</label>
        <input id="lf-telephone" class="lf__input" type="tel" inputMode="tel" autoComplete="tel" placeholder="06 12 34 56 78" value={c.telephone} onInput={set('telephone')} {...aria('telephone')} />
        {err('telephone')}
      </div>
      <div class="lf__field">
        <label for="lf-email">Email {p.emailObligatoire ? '' : <span class="lf__opt">(facultatif, pour recevoir la confirmation)</span>}</label>
        <input id="lf-email" class="lf__input" type="email" inputMode="email" autoComplete="email" value={c.email} onInput={set('email')} {...aria('email')} />
        {err('email')}
      </div>
      <fieldset class="lf__field lf__creneaux">
        <legend>Quand préférez-vous être rappelé(e) ?</legend>
        <div class="lf__pills">
          {p.step.creneaux.map((o, i) => (
            <label class={`lf__pill${c.creneau === o.value ? ' is-selected' : ''}`}>
              <input
                type="radio"
                name="creneau"
                id={i === 0 ? 'lf-creneau' : undefined}
                value={o.value}
                checked={c.creneau === o.value}
                onChange={set('creneau')}
              />
              {o.label}
            </label>
          ))}
        </div>
        {err('creneau')}
      </fieldset>
      <div class="lf__hp" aria-hidden="true">
        <label for="lf-website">Ne pas remplir</label>
        <input id="lf-website" name="website" tabIndex={-1} autoComplete="off" value={website} onInput={(e) => setWebsite((e.currentTarget as HTMLInputElement).value)} />
      </div>
      <div class="lf__consent">
        <input
          id="lf-consent"
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent((e.currentTarget as HTMLInputElement).checked);
            setErrors(({ consent: _, ...rest }) => rest);
          }}
          {...aria('consent')}
        />
        <label for="lf-consent">
          {avant}
          <a href="/confidentialite" target="_blank">
            {p.consent.lien}
          </a>
          {apres}
        </label>
      </div>
      {err('consent')}
      {message && (
        <p class="lf__err" role="alert">
          {message}
        </p>
      )}
      <button class="btn btn--primary lf__next" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Envoi…' : 'Être rappelé(e)'}
      </button>
    </form>
  );
}

export type { Step };
