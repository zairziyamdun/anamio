import type { IntakeSummary } from '../doctor/summary';

export interface EmrEntry {
  intakeId: string;
  patientId: string;
  confirmedById: string;
  confirmedAt: Date;
  summary: IntakeSummary;
}

/** Электронная медкарта. Сейчас mock; МИС DCH подключается ещё одной реализацией. */
export interface EmrProvider {
  /** Идемпотентно по intakeId: повтор не создаёт вторую запись. */
  write(entry: EmrEntry): Promise<void>;
}

export const EMR_PROVIDER = Symbol('EMR_PROVIDER');
