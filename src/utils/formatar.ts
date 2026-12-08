const DIRECOES = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'] as const;
const DIRECOES_EXTENSO: Record<(typeof DIRECOES)[number], string> = {
  N: 'Norte',
  NE: 'Nordeste',
  L: 'Leste',
  SE: 'Sudeste',
  S: 'Sul',
  SO: 'Sudoeste',
  O: 'Oeste',
  NO: 'Noroeste',
};


export function direcao(graus: number): (typeof DIRECOES)[number] {
  const indice = Math.round((((graus % 360) + 360) % 360) / 45) % 8;
  return DIRECOES[indice];
}

export function direcaoPorExtenso(graus: number): string {
  return DIRECOES_EXTENSO[direcao(graus)];
}


export function formatarRumo(graus: number | null): string {
  if (graus === null) return 'sem bússola';
  return `${Math.round(graus)}° ${direcao(graus)}`;
}

/** Ex.: "apontando para Sudeste, 135°" */
export function formatarRumoExtenso(graus: number | null): string {
  if (graus === null) return 'Rumo indisponível (sem bússola)';
  return `Apontando para ${direcaoPorExtenso(graus)}, ${Math.round(graus)}°`;
}


export function formatarData(segundos: number): string {
  const d = new Date(segundos * 1000);
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} ${dois(
    d.getHours()
  )}:${dois(d.getMinutes())}`;
}

export function formatarCoordenada(valor: number | null): string {
  return valor === null ? '—' : valor.toFixed(5);
}

export function formatarPrecisao(metros: number | null): string {
  return metros === null ? '—' : `± ${metros.toFixed(1)} m`;
}
