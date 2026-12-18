import { useMemo, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { useStore, go, back } from '../store';
import { Button, Card, Chip, Field, Notice, PageHeader, SectionTitle, Segmented, Stat, inputCls } from '../components/ui';
import type { Profile } from '../lib/types';
import { totals, runRecords } from '../lib/stats';
import { dateShort, duration, km } from '../lib/format';

const GOALS = ['Melhorar o condicionamento', 'Correr 5 km', 'Correr 10 km', 'Ganhar força', 'Mais mobilidade', 'Evoluir no futebol', 'Manter a regularidade', 'Saúde e bem-estar'];
const PREFS = ['Corrida ao ar livre', 'Treino em casa', 'Peso corporal', 'Treinos curtos', 'Futebol', 'Alongamento', 'Treino com halteres'];
const TIMES = ['Manhã', 'Tarde', 'Noite', 'Variável'];

export function ProfileScreen() {
  const { profile, saveProfile, activities } = useStore();
  const [p, setP] = useState<Profile>(profile);
  const [saved, setSaved] = useState(false);
  const [customGoal, setCustomGoal] = useState('');
  // Campos numéricos ficam como texto enquanto o usuário digita; validados ao salvar.
  const [nums, setNums] = useState({ age: String(profile.age ?? ''), heightCm: String(profile.heightCm ?? ''), weightKg: String(profile.weightKg ?? '') });
  const [numErr, setNumErr] = useState('');
  const t = useMemo(() => totals(activities), [activities]);
  const rec = useMemo(() => runRecords(activities), [activities]);
  const first = activities.length ? activities[activities.length - 1].startedAt : null;

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setP({ ...p, [k]: v });
    setSaved(false);
  };
  const parseNum = (s: string, min: number, max: number, label: string): number | undefined | Error => {
    const t = s.trim().replace(',', '.');
    if (t === '') return undefined;
    const n = Number(t);
    if (!Number.isFinite(n) || n < min || n > max) return new Error(`${label}: informe um valor entre ${min} e ${max}.`);
    return n;
  };
  const setNum = (k: keyof typeof nums, v: string) => {
    setNums({ ...nums, [k]: v.replace(/[^\d.,]/g, '') });
    setSaved(false);
  };
  const save = async () => {
    const age = parseNum(nums.age, 5, 110, 'Idade');
    const heightCm = parseNum(nums.heightCm, 80, 250, 'Altura');
    const weightKg = parseNum(nums.weightKg, 25, 300, 'Peso');
    const err = [age, heightCm, weightKg].find((x) => x instanceof Error) as Error | undefined;
    if (err) return setNumErr(err.message);
    setNumErr('');
    const next = { ...p, name: p.name.trim(), age: age as number | undefined, heightCm: heightCm as number | undefined, weightKg: weightKg as number | undefined };
    await saveProfile(next);
    setP(next);
    setSaved(true);
  };
  const toggle = (k: 'goals' | 'preferences', v: string) => set(k, p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v]);

  return (
    <div>
      <PageHeader title="Perfil" back={() => back()} />
      <Card className="p-4">
        <Field label="Nome"><input className={inputCls} value={p.name} onChange={(e) => set('name', e.target.value)} placeholder="Seu nome" /></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Idade"><input inputMode="numeric" className={inputCls} value={nums.age} onChange={(e) => setNum('age', e.target.value)} /></Field>
          <Field label="Altura (cm)"><input inputMode="numeric" className={inputCls} value={nums.heightCm} onChange={(e) => setNum('heightCm', e.target.value)} /></Field>
          <Field label="Peso (kg)"><input inputMode="decimal" className={inputCls} value={nums.weightKg} onChange={(e) => setNum('weightKg', e.target.value)} placeholder="opcional" /></Field>
        </div>
        <p className="-mt-2 text-xs text-muted">O peso é opcional e usado apenas para estimar calorias. Sem ele, usamos 70 kg como referência.</p>
      </Card>

      <SectionTitle>Objetivos</SectionTitle>
      <div className="flex flex-wrap gap-1.5">
        {[...GOALS, ...p.goals.filter((g) => !GOALS.includes(g))].map((g) => <Chip key={g} active={p.goals.includes(g)} onClick={() => toggle('goals', g)}>{g}</Chip>)}
      </div>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (customGoal.trim()) { set('goals', [...p.goals, customGoal.trim()]); setCustomGoal(''); } }}>
        <input className={inputCls} value={customGoal} onChange={(e) => setCustomGoal(e.target.value)} placeholder="Outro objetivo" />
        <Button type="submit" variant="secondary" disabled={!customGoal.trim()}>Adicionar</Button>
      </form>

      <SectionTitle>Preferências de treino</SectionTitle>
      <div className="flex flex-wrap gap-1.5">
        {PREFS.map((g) => <Chip key={g} active={p.preferences.includes(g)} onClick={() => toggle('preferences', g)}>{g}</Chip>)}
      </div>

      <SectionTitle>Horário preferido</SectionTitle>
      <Segmented value={p.preferredTime ?? ''} onChange={(v) => set('preferredTime', v)} options={TIMES.map((x) => ({ value: x, label: x }))} />

      <SectionTitle>Nível no futebol</SectionTitle>
      <Segmented value={p.footballLevel} onChange={(v) => set('footballLevel', v)} options={[{ value: 'iniciante', label: 'Iniciante' }, { value: 'intermediario', label: 'Intermediário' }, { value: 'avancado', label: 'Avançado' }]} />

      {numErr && <div className="mt-4"><Notice tone="warn">{numErr}</Notice></div>}
      <Button size="lg" className="mt-6 w-full" icon={saved ? <Check size={18} /> : undefined} onClick={save}>
        {saved ? 'Perfil salvo' : 'Salvar perfil'}
      </Button>

      <SectionTitle>Histórico de atividades</SectionTitle>
      <Card className="p-4" onClick={() => go('historico')}>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Atividades" value={t.count} />
          <Stat label="Tempo total" value={duration(t.durationSec)} />
          <Stat label="Km corridos" value={km(rec.totalDistanceM, 1)} />
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm text-muted">
          <span>{first ? `Primeira atividade em ${dateShort(first)}` : 'Nenhuma atividade ainda'}</span>
          <ChevronRight size={16} />
        </div>
      </Card>
    </div>
  );
}
