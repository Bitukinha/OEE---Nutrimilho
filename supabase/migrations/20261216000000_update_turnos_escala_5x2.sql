-- Escala 5x2 a partir de 16/12/2026: A 06:10-14:22, B 14:22-22:22, C 22:22-06:10
-- O cálculo do OEE usa os horários definidos em src/lib/dateUtils.ts (por data);
-- aqui só se mantém o cadastro de turnos coerente com eles.

UPDATE public.turnos SET hora_inicio = '06:10', hora_fim = '14:22' WHERE nome = 'Turno A';
UPDATE public.turnos SET hora_inicio = '14:22', hora_fim = '22:22' WHERE nome = 'Turno B';
UPDATE public.turnos SET hora_inicio = '22:22', hora_fim = '06:10' WHERE nome = 'Turno C';
