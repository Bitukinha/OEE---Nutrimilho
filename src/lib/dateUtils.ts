/**
 * Utility para garantir que datas sejam manipuladas corretamente sem problemas de timezone
 */

/**
 * Formata uma data ISO string (YYYY-MM-DD) sem conversão de timezone
 * Garante que a data seja preservada exatamente como inserida
 */
export function formatDateISO(date: Date | string): string {
  if (typeof date === 'string') {
    return date; // Se já é string ISO, retorna como está
  }
  
  // Se for Date object, formata sem conversão de timezone
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
}

/**
 * Parse uma data ISO string preservando o dia exato
 * Evita conversões de timezone
 */
export function parseDateISO(dateStr: string): Date {
  // Trata string ISO como local date, não UTC
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Converte "HH:MM" ou "HH:MM:SS" em minutos desde meia-noite */
function parseHoraMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + (m || 0);
}

/** Primeiro dia (YYYY-MM-DD) da escala 5x2. Datas anteriores continuam na escala 6x1. */
export const INICIO_ESCALA_5X2 = '2026-12-16';

/** Tempo planejado por turno na escala antiga (6x1) */
const TEMPO_PLANEJADO_6X1_MINUTOS = 440;

interface HorarioTurno {
  inicio: string;
  fim: string;
}

const HORARIOS_6X1: Record<string, HorarioTurno> = {
  'Turno A': { inicio: '06:00', fim: '14:20' },
  'Turno B': { inicio: '14:20', fim: '22:40' },
  'Turno C': { inicio: '22:40', fim: '06:00' },
};

export const HORARIOS_5X2: Record<string, HorarioTurno> = {
  'Turno A': { inicio: '06:10', fim: '14:22' },
  'Turno B': { inicio: '14:22', fim: '22:22' },
  'Turno C': { inicio: '22:22', fim: '06:10' },
};

export function isEscala5x2(data: string): boolean {
  return data >= INICIO_ESCALA_5X2;
}

/** Sábado ou domingo trabalhado na escala 5x2 (segunda a sexta) é produção extra. */
export function isDiaExtra(data?: string | null): boolean {
  if (!data || !isEscala5x2(data)) return false;
  const diaSemana = parseDateISO(data).getDay();
  return diaSemana === 0 || diaSemana === 6;
}

/** Texto com os horários dos turnos vigentes na data */
export function descreverHorariosTurnos(data: string): string {
  return Object.entries(isEscala5x2(data) ? HORARIOS_5X2 : HORARIOS_6X1)
    .map(([nome, h]) => `${nome.replace('Turno ', '')}: ${h.inicio}–${h.fim}`)
    .join(' · ');
}

/** Calcula duração do turno em minutos (suporta turnos que cruzam meia-noite) */
export function calcularDuracaoTurnoMinutos(horaInicio: string, horaFim: string): number {
  const inicio = parseHoraMinutos(horaInicio);
  const fim = parseHoraMinutos(horaFim);
  return fim > inicio ? fim - inicio : 24 * 60 - inicio + fim;
}

/**
 * Tempo planejado do turno na data do registro: duração cheia na escala 5x2,
 * 440 minutos na 6x1. Os horários da 5x2 vêm de HORARIOS_5X2; os do banco só são
 * usados para turnos fora da escala A/B/C.
 */
export function calcularTempoPlanejadoTurnoMinutos(
  turno: { nome?: string; hora_inicio?: string; hora_fim?: string },
  data: string,
): number {
  if (isEscala5x2(data)) {
    const horario = HORARIOS_5X2[turno.nome ?? ''];
    if (horario) return calcularDuracaoTurnoMinutos(horario.inicio, horario.fim);
  }
  if (!turno.hora_inicio || !turno.hora_fim) return TEMPO_PLANEJADO_6X1_MINUTOS;
  const duracao = calcularDuracaoTurnoMinutos(turno.hora_inicio, turno.hora_fim);
  return isEscala5x2(data) ? duracao : Math.min(duracao, TEMPO_PLANEJADO_6X1_MINUTOS);
}

/**
 * Dado um mês no formato "YYYY-MM" (valor de um <input type="month">), retorna o
 * intervalo de datas ISO daquele mês inteiro. Se o mês ainda não terminou (mês atual),
 * o fim do intervalo é limitado a hoje em vez do último dia do mês.
 */
export function getRangeDoMes(mesStr: string): { inicio: string; fim: string } {
  const [ano, mes] = mesStr.split('-').map(Number);
  const inicio = new Date(ano, mes - 1, 1);
  const ultimoDiaDoMes = new Date(ano, mes, 0);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const fim = ultimoDiaDoMes > hoje ? hoje : ultimoDiaDoMes;
  return { inicio: formatDateISO(inicio), fim: formatDateISO(fim) };
}

/** Calcula disponibilidade considerando que as paradas não podem ultrapassar o tempo planejado */
export function calcularDisponibilidadeComParadas(tempoPlanejadoMinutos: number, paradasMinutos: number): number {
  const planejado = Math.max(0, tempoPlanejadoMinutos);
  if (planejado <= 0) return 0;

  const paradas = Math.max(0, Math.min(paradasMinutos, planejado));
  const tempoDisponivel = Math.max(0, planejado - paradas);
  return Number(((tempoDisponivel / planejado) * 100).toFixed(1));
}
