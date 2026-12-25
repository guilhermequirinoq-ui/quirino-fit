import { useMemo, useState } from 'react';
import { Dumbbell, Footprints, Plus, Trash2, Trophy, Activity as ActivityIcon, Search } from 'lucide-react';
import { useStore, go, back } from '../store';
import { Button, Card, Chip, Empty, Field, Notice, PageHeader, Segmented, cx, inputCls } from '../components/ui';
import { ExercisePicker } from './Training';
import { CATEGORIES, exerciseById } from '../data/exercises';
import { ACTIVITY_LABEL } from '../lib/stats';
import { avgSpeedKmh, paceSecPerKm, estimateRunCalories, estimateMetCalories } from '../lib/geo';
import { num, pace } from '../lib/format';
import { uid, ymd } from '../lib/dates';
import type { Activity, ActivityExercise, ActivityType, Intensity } from '../lib/types';

const MET: Record<ActivityType, number> = { run: 9, workout: 4.5, football: 7, other: 4 };
const OTHER_SUGGESTIONS = ['Caminhada', 'Bicicleta', 'Natação', 'Esteira', 'Alongamento', 'Funcional'];

const TYPES: { value: ActivityType; label: string; icon: typeof Footprints }[] = [
  { value: 'run', label: 'Corrida', icon: Footprints },
  { value: 'workout', label: 'Treino', icon: Dumbbell },
  { value: 'football', label: 'Futebol', icon: Trophy },
  { value: 'other', label: 'Outra', icon: ActivityIcon },
];

/** Linha de exercício em edição (valores como texto para não atrapalhar a digitação). */
interface ExRow {
  key: string;
  id: string;
  name: string;
  sets: string;
  reps: string;
  weight: string;
}

const toNum = (s: string) => Number(s.trim().replace(',', '.'));
const pad = (n: number) => String(n).padStart(2, '0');

function exerciseDetail(sets?: number, reps?: number, weightKg?: number) {
  const parts: string[] = [];
  if (sets && reps) parts.push(`${sets} × ${reps}`);
  else if (sets) parts.push(`${sets} ${sets === 1 ? 'série' : 'séries'}`);
  else if (reps) parts.push(`${reps} rep.`);
  if (weightKg) parts.push(`${num(weightKg, weightKg % 1 ? 1 : 0)} kg`);
  return parts.join(' · ') || undefined;
}

function rowsFrom(list?: ActivityExercise[]): ExRow[] {
  return (list ?? []).map((e) => ({
    key: uid(),
    id: e.id,
    name: e.name,
    sets: e.sets ? String(e.sets) : '',
    reps: e.reps ? String(e.reps) : '',
    weight: e.weightKg ? String(e.weightKg).replace('.', ',') : '',
  }));
}

/**
 * Registrar (ou editar) uma corrida, treino, partida ou outra atividade feita sem o rastreamento do app.
 * typeParam: tipo pré-selecionado; editId: atividade existente a editar.
 */
export function LogActivity({ typeParam, editId }: { typeParam?: string; editId?: string }) {
  const { activities, saveActivity, profile } = useStore();
  const editing = editId ? activities.find((a) => a.id === editId) : undefined;
  const hasRoute = !!editing?.route && editing.route.length > 1;
  const now = new Date();
  const base = editing ? new Date(editing.startedAt) : now;
  const initialType: ActivityType = editing?.type ?? (TYPES.some((t) => t.value === typeParam) ? (typeParam as ActivityType) : 'run');

  const [type, setType] = useState<ActivityType>(initialType);
  const [title, setTitle] = useState(editing?.title ?? '');
  const [date, setDate] = useState(ymd(base));
  const [start, setStart] = useState(editing ? `${pad(base.getHours())}:${pad(base.getMinutes())}` : `${pad(now.getHours())}:00`);
  const durSec = editing?.durationSec ?? (initialType === 'run' ? 30 * 60 : 60 * 60);
  const [hh, setHh] = useState(String(Math.floor(durSec / 3600)));
  const [mm, setMm] = useState(String(Math.floor((durSec % 3600) / 60)));
  const [ss, setSs] = useState(String(durSec % 60));
  const [distance, setDistance] = useState(editing?.distanceM ? String(editing.distanceM / 1000).replace('.', ',') : '');
  const [intensity, setIntensity] = useState<Intensity>(editing?.intensity ?? 'moderada');
  const [cats, setCats] = useState<string[]>(() =>
    editing?.category ? CATEGORIES.filter((c) => editing.category!.split(', ').includes(c.label)).map((c) => c.id) : []
  );
  const [rows, setRows] = useState<ExRow[]>(() => rowsFrom(editing?.exercises));
  const [picker, setPicker] = useState(false);
  const [custom, setCustom] = useState('');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [err, setErr] = useState('');

  const seconds = (toNum(hh || '0') || 0) * 3600 + (toNum(mm || '0') || 0) * 60 + (toNum(ss || '0') || 0);
  const usesDistance = type !== 'workout';
  const distKm = usesDistance && distance ? toNum(distance) : 0;
  const preview = useMemo(() => {
    if (!(seconds > 0 && distKm > 0 && Number.isFinite(distKm))) return null;
    return { pace: paceSecPerKm(distKm * 1000, seconds), speed: avgSpeedKmh(distKm * 1000, seconds) };
  }, [seconds, distKm]);

  if (editId && !editing) {
    return (
      <div>
        <PageHeader title="Editar atividade" back={() => back('historico')} />
        <Empty icon={<ActivityIcon size={20} />} title="Atividade não encontrada" text="Ela pode ter sido apagada." />
      </div>
    );
  }

  const addExercise = (id: string) => {
    const e = exerciseById(id);
    if (!e) return;
    const reps = e.reps && /^\d+$/.test(e.reps) ? e.reps : '';
    setRows((r) => [...r, { key: uid(), id: e.id, name: e.name, sets: String(e.sets), reps, weight: '' }]);
    if (!cats.includes(e.category)) setCats((c) => [...c, e.category]);
    setPicker(false);
  };
  const addCustom = () => {
    const name = custom.trim();
    if (!name) return;
    setRows((r) => [...r, { key: uid(), id: `custom-${uid()}`, name, sets: '3', reps: '10', weight: '' }]);
    setCustom('');
  };
  const updateRow = (key: string, patch: Partial<ExRow>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  const save = async () => {
    setErr('');
    if (!hasRoute) {
      if (!(seconds > 0) || seconds > 24 * 3600) return setErr('Informe uma duração válida (até 24 h).');
      if (type === 'run' && !distance) return setErr('Informe a distância da corrida em km.');
      if (usesDistance && distance && (!Number.isFinite(distKm) || distKm <= 0 || distKm > 500)) return setErr('Distância inválida.');
      if (preview && type === 'run' && preview.speed > 30) return setErr('Velocidade acima de 30 km/h. Confira a distância e o tempo.');
    }
    const exercises: ActivityExercise[] = [];
    for (const r of rows) {
      const sets = r.sets ? toNum(r.sets) : undefined;
      const reps = r.reps ? toNum(r.reps) : undefined;
      const weightKg = r.weight ? toNum(r.weight) : undefined;
      const bad = (v: number | undefined, max: number) => v !== undefined && (!Number.isFinite(v) || v < 0 || v > max);
      if (bad(sets, 50) || bad(reps, 1000) || bad(weightKg, 1000)) return setErr(`Confira os números de "${r.name}".`);
      exercises.push({
        id: r.id, name: r.name, done: true,
        sets: sets ? Math.round(sets) : undefined,
        reps: reps ? Math.round(reps) : undefined,
        weightKg: weightKg || undefined,
        detail: exerciseDetail(sets && Math.round(sets), reps && Math.round(reps), weightKg),
      });
    }

    let startedAt: number;
    let sec: number;
    let distanceM: number | undefined;
    if (hasRoute && editing) {
      // Corrida com GPS: tempo, data e distância vêm do rastreamento.
      startedAt = editing.startedAt;
      sec = editing.durationSec;
      distanceM = editing.distanceM;
    } else {
      const [h, m] = start.split(':').map(Number);
      const [y, mo, d] = date.split('-').map(Number);
      startedAt = new Date(y, mo - 1, d, h || 0, m || 0).getTime();
      if (!Number.isFinite(startedAt)) return setErr('Data ou hora inválida.');
      if (startedAt > Date.now()) return setErr('A data não pode estar no futuro.');
      sec = Math.round(seconds);
      distanceM = distKm ? Math.round(distKm * 1000) : undefined;
    }

    const workoutMet = exercises.length
      ? exercises.reduce((s, e) => s + (exerciseById(e.id)?.met ?? MET.workout), 0) / exercises.length
      : MET.workout;
    const factor = intensity === 'intensa' ? 1.2 : intensity === 'leve' ? 0.7 : 1;
    const catLabel = cats.map((c) => CATEGORIES.find((x) => x.id === c)?.label ?? c).join(', ');
    const defaultTitle = type === 'football' ? 'Futebol' : type === 'workout' && catLabel ? `Treino de ${catLabel.toLowerCase()}` : ACTIVITY_LABEL[type];

    const act: Activity = {
      ...(editing ?? {}),
      id: editing?.id ?? uid(),
      type,
      title: title.trim() || defaultTitle,
      startedAt,
      endedAt: hasRoute && editing ? editing.endedAt : startedAt + sec * 1000,
      durationSec: sec,
      distanceM,
      avgSpeedKmh: distanceM ? avgSpeedKmh(distanceM, sec) : undefined,
      paceSecPerKm: distanceM && type === 'run' ? paceSecPerKm(distanceM, sec) : undefined,
      caloriesEst:
        hasRoute && editing?.caloriesEst !== undefined
          ? editing.caloriesEst
          : type === 'run' && distanceM
            ? estimateRunCalories(distanceM, sec, profile.weightKg)
            : estimateMetCalories((type === 'workout' ? workoutMet : MET[type]) * factor, sec, profile.weightKg),
      intensity,
      category: type === 'workout' ? catLabel || undefined : editing?.type === type ? editing.category : undefined,
      exercises: type === 'workout' || exercises.length ? exercises : undefined,
      notes: notes.trim() || undefined,
    };
    if (type !== 'workout' && !exercises.length) delete act.exercises;
    await saveActivity(act);
    go(`historico/${act.id}`);
  };

  const timeInput = (value: string, set: (v: string) => void, label: string, max: number) => (
    <label className="flex-1">
      <input
        inputMode="numeric"
        aria-label={label}
        className={cx(inputCls, 'text-center tnum')}
        value={value}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, '').slice(0, 2);
          set(v && Number(v) > max ? String(max) : v);
        }}
      />
      <span className="mt-1 block text-center text-[11px] text-muted">{label}</span>
    </label>
  );

  return (
    <div>
      <PageHeader
        title={editing ? 'Editar atividade' : 'Registrar atividade'}
        subtitle={editing ? editing.title : 'Corrida, treino ou jogo feito sem o rastreamento do app'}
        back={() => back(editing ? `historico/${editing.id}` : 'historico')}
      />

      {!editing && (
        <div className="mb-4 grid grid-cols-4 gap-2">
          {TYPES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setType(value)}
              className={cx(
                'flex h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl border text-[12px] font-semibold transition-colors',
                type === value ? 'border-green bg-green/10 text-white' : 'border-line bg-bg2 text-muted'
              )}
            >
              <Icon size={18} className={type === value ? 'text-green' : ''} />
              {label}
            </button>
          ))}
        </div>
      )}

      {hasRoute && <div className="mb-4"><Notice>Corrida gravada com GPS: data, tempo e distância vêm do rastreamento e não podem ser alterados.</Notice></div>}

      <Field label="Título (opcional)">
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={type === 'other' ? 'Ex.: Caminhada' : type === 'football' ? 'Futebol' : ACTIVITY_LABEL[type]} />
      </Field>
      {type === 'other' && !title && (
        <div className="-mt-2 mb-4 flex flex-wrap gap-2">
          {OTHER_SUGGESTIONS.map((s) => <Chip key={s} onClick={() => setTitle(s)}>{s}</Chip>)}
        </div>
      )}

      {!hasRoute && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Data"><input type="date" className={inputCls} value={date} max={ymd(now)} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Início"><input type="time" className={inputCls} value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          </div>
          <div className="mb-4">
            <span className="mb-1.5 block text-[13px] font-medium text-muted">Duração</span>
            <div className="flex gap-2">
              {timeInput(hh, setHh, 'horas', 23)}
              {timeInput(mm, setMm, 'min', 59)}
              {timeInput(ss, setSs, 'seg', 59)}
            </div>
          </div>
          {usesDistance && (
            <Field label={type === 'run' ? 'Distância (km)' : 'Distância (km, opcional)'}>
              <input inputMode="decimal" className={inputCls} value={distance} onChange={(e) => setDistance(e.target.value)} placeholder="Ex.: 5,2" />
            </Field>
          )}
          {preview && (
            <Card className="-mt-1 mb-4 grid grid-cols-2 gap-3 p-3.5">
              <div>
                <div className="text-[11px] uppercase tracking-[.1em] text-muted">Ritmo médio</div>
                <div className="tnum text-lg font-semibold">{pace(preview.pace)} <span className="text-xs font-normal text-muted">/km</span></div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-[.1em] text-muted">Velocidade</div>
                <div className="tnum text-lg font-semibold">{num(preview.speed, 1)} <span className="text-xs font-normal text-muted">km/h</span></div>
              </div>
            </Card>
          )}
        </>
      )}

      <Field label="Intensidade">
        <Segmented value={intensity} onChange={setIntensity} options={[{ value: 'leve', label: 'Leve' }, { value: 'moderada', label: 'Moderada' }, { value: 'intensa', label: 'Intensa' }]} />
      </Field>

      {type === 'workout' && (
        <>
          <div className="mb-4">
            <span className="mb-1.5 block text-[13px] font-medium text-muted">Grupos trabalhados</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <Chip key={c.id} active={cats.includes(c.id)} onClick={() => setCats((x) => (x.includes(c.id) ? x.filter((y) => y !== c.id) : [...x, c.id]))}>{c.label}</Chip>
              ))}
            </div>
          </div>

          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[13px] font-medium text-muted">Exercícios ({rows.length})</span>
            <button type="button" onClick={() => setPicker(true)} className="flex items-center gap-1 text-[13px] font-semibold text-green"><Search size={14} /> Da biblioteca</button>
          </div>
          {rows.length === 0 && <p className="mb-3 text-sm text-muted">Opcional. Adicione os exercícios feitos para acompanhar séries, repetições e carga.</p>}
          {rows.map((r) => (
            <Card key={r.key} className="mb-2 p-3">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="text-[15px] font-medium leading-tight">{r.name}</div>
                <button type="button" aria-label={`Remover ${r.name}`} onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} className="-m-1 p-1 text-muted"><Trash2 size={16} /></button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([['sets', 'Séries', 'numeric'], ['reps', 'Repetições', 'numeric'], ['weight', 'Carga (kg)', 'decimal']] as const).map(([k, label, mode]) => (
                  <label key={k}>
                    <span className="mb-1 block text-[11px] text-muted">{label}</span>
                    <input inputMode={mode} className={cx(inputCls, 'h-10 text-center tnum')} value={r[k]} placeholder={k === 'weight' ? '—' : ''} onChange={(e) => updateRow(r.key, { [k]: e.target.value })} />
                  </label>
                ))}
              </div>
            </Card>
          ))}
          <div className="mb-4 flex gap-2">
            <input className={cx(inputCls, 'flex-1')} value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustom())} placeholder="Outro exercício" aria-label="Nome do exercício" />
            <Button variant="secondary" icon={<Plus size={16} />} onClick={addCustom} disabled={!custom.trim()} aria-label="Adicionar exercício">Adicionar</Button>
          </div>
          {picker && <ExercisePicker categories={cats.length ? cats : ['pernas']} exclude={rows.map((r) => r.id)} onPick={addExercise} onClose={() => setPicker(false)} />}
        </>
      )}

      <Field label="Observações">
        <textarea className={cx(inputCls, 'h-24 py-2')} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Como foi? Local, sensação, dores..." />
      </Field>
      {err && <div className="mb-3"><Notice tone="warn">{err}</Notice></div>}
      <Button size="lg" className="w-full" onClick={save}>{editing ? 'Salvar alterações' : 'Salvar atividade'}</Button>
      {!editing && <p className="mt-3 text-center text-xs text-muted">Sem rota de GPS. Calorias são uma estimativa.</p>}
    </div>
  );
}
