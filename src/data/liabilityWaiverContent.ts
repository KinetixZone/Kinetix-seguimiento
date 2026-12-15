export const CURRENT_LIABILITY_WAIVER_VERSION = 'Carta Responsiva v1.0';

const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function formatMexicoCityDateParts(dateInput?: string | Date): {
  day: string;
  month: string;
  yearTwoDigits: string;
  fullDisplay: string;
} {
  const d = dateInput ? new Date(dateInput) : new Date();
  const valid = isNaN(d.getTime()) ? new Date() : d;
  const day = String(valid.getDate()).padStart(2, '0');
  const month = MONTHS_ES[valid.getMonth()] || 'enero';
  const fullYear = String(valid.getFullYear());
  const yearTwoDigits = fullYear.slice(-2);
  return {
    day,
    month,
    yearTwoDigits,
    fullDisplay: `${day} de ${month} de ${fullYear}`,
  };
}

export function isAthleteMinorByBirthDate(birthDate?: string): boolean {
  if (!birthDate) return false;
  const dob = new Date(`${birthDate}T00:00:00`);
  if (isNaN(dob.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age < 18;
}

export const WAIVER_TITLE = 'CARTA RESPONSIVA PARA ENTRENAMIENTOS PERSONALIZADOS';

export const ADULT_WAIVER_PARAGRAPHS: string[] = [
  'Ser mexicano (a), mayor de edad, con plena capacidad de goce y ejercicio de mis derechos.',
  'Declaro que me encuentro en plena capacidad física y mental para comprender los términos de este instrumento.',
  'Que es mi voluntad integrarme al entrenamiento personalizado diseñado por Kinetix Functional Zone, sus representantes y equipo de entrenadores, incluyendo a Jorge Antonio González Hernández (en adelante el gimnasio / entrenador) bajo los términos y condiciones previamente establecidas.',
  'Bajo protesta de decir verdad manifiesto que estoy en pleno uso de mis facultades mentales y que conozco los riesgos de accidentes y/o lesiones que implica realizar cualquier actividad física.',
  'Que me encuentro en condiciones físicas óptimas para realizar las actividades de acuerdo con el plan de entrenamiento establecido y que no cuento con alguna enfermedad, lesión y/o padecimiento que pudiese poner en riesgo mi vida y estado de salud al realizar las rutinas y ejercicios.',
  'Asimismo, me comprometo a comunicar de manera previa a la realización de los ejercicios o actividades cualquier situación de riesgo relacionada con mi salud, como lo son alergias, enfermedades, padecimientos, lesiones, entre otros, los cuales, por su naturaleza pudieran significar una limitación y riesgo para realizar actividad física.',
  'Adicionalmente, me obligo en todo momento a informar inmediatamente al entrenador cualquier molestia, incomodidad, dolor u otro síntoma que considere pueda afectar mi salud o la ponga en riesgo durante los entrenamientos.',
  'Por lo anterior asumo la completa responsabilidad de cualquier lesión que pueda resultar durante los entrenamientos.',
  'Finalmente, manifiesto que conozco los alcances de dicha responsiva y por ello deslindo y eximo de toda responsabilidad civil, penal, mercantil, administrativa, o cualquier otra que pudiese ser imputable a Kinetix Functional Zone, sus titulares, representantes y/o equipo de entrenadores en caso de accidente, lesión o muerte durante el desarrollo del entrenamiento.',
  'En caso de accidente, acepto ser trasladado a cualquier institución médica quedando bajo mi responsabilidad todos los gastos que de ellos se deriven. Así mismo me comprometo a respetar y acatar las condiciones y reglas para el desarrollo del entrenamiento personalizado.',
];

export const MINOR_WAIVER_PARAGRAPHS: string[] = [
  'Doy autorización para que mi hijo (a) se integre al entrenamiento personalizado diseñado por Kinetix Functional Zone, sus representantes y equipo de entrenadores, incluyendo a Jorge Antonio González Hernández (en adelante el gimnasio / entrenador) bajo los términos y condiciones previamente establecidas.',
  'Bajo protesta de decir verdad manifiesto que el menor se encuentra en condiciones físicas óptimas para realizar las actividades de acuerdo con el plan de entrenamiento establecido y que no cuenta con alguna enfermedad, lesión y/o padecimiento que pudiese poner en riesgo su vida y estado de salud al realizar las rutinas y ejercicios.',
  'Asimismo, me comprometo a comunicar de manera previa a la realización de los ejercicios o actividades cualquier situación de riesgo relacionada con la salud del menor, como lo son alergias, enfermedades, padecimientos, lesiones, entre otros, los cuales, por su naturaleza pudieran significar una limitación y riesgo para realizar actividad física.',
  'Adicionalmente, me obligo en todo momento a informar inmediatamente al entrenador cualquier molestia, incomodidad, dolor u otro síntoma que considere pueda afectar la salud del menor o la ponga en riesgo durante los entrenamientos.',
  'En ese sentido manifiesto que conozco los riesgos de accidentes y/o lesiones que implica realizar cualquier actividad física, por lo cual asumo la completa responsabilidad de cualquier lesión que pueda tener mi menor hijo durante los entrenamientos.',
  'Finalmente, manifiesto que conozco los alcances de dicha responsiva y por ello deslindo y eximo de toda responsabilidad civil, penal, mercantil, administrativa, o cualquier otra que pudiese ser imputable a Kinetix Functional Zone, sus titulares, representantes y/o equipo de entrenadores en caso de accidente, lesión o muerte durante el desarrollo del entrenamiento de mi menor hijo.',
  'En caso de accidente, acepto que sea trasladado a cualquier institución médica quedando bajo mi responsabilidad todos los gastos que de ellos se deriven. Así mismo me comprometo a respetar y acatar las condiciones y reglas para el desarrollo del entrenamiento personalizado.',
];
