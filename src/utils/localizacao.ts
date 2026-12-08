import * as Location from 'expo-location';

import { garantirPermissao } from './permissoes';

export type Posicao = { latitude: number; longitude: number; precisao: number | null };

export type ResultadoPosicao =
  | { ok: true; posicao: Posicao; aproximada: boolean }
  | { ok: false; motivo: 'negada' | 'desligada' | 'falhou' };

const TEMPO_LIMITE_MS = 15000;

export const PRECISAO_RUIM_M = 50;

function comTempoLimite<T>(promessa: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('tempo esgotado')), ms);
    promessa.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}

function converter(pos: Location.LocationObject): Posicao {
  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    precisao: pos.coords.accuracy ?? null,
  };
}

export async function obterPosicaoAtual(): Promise<ResultadoPosicao> {
  const permitido = await garantirPermissao({
    recurso: 'localização',
    motivo:
      'O Diário de campo anexa a latitude, a longitude e a precisão (GPS) ao registro, no instante em que você salva.',
    avisarSeNegada: false, 
    consultar: Location.getForegroundPermissionsAsync,
    solicitar: Location.requestForegroundPermissionsAsync,
  });
  if (!permitido) return { ok: false, motivo: 'negada' };

  try {
    const ligado = await Location.hasServicesEnabledAsync();
    if (!ligado) return { ok: false, motivo: 'desligada' };
  } catch {
   
  }

  try {
    const pos = await comTempoLimite(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      TEMPO_LIMITE_MS
    );
    return { ok: true, posicao: converter(pos), aproximada: false };
  } catch (erro) {
    
    console.warn('GPS não respondeu a tempo', erro);
    try {
      const ultima = await Location.getLastKnownPositionAsync({ maxAge: 2 * 60 * 1000 });
      if (ultima) return { ok: true, posicao: converter(ultima), aproximada: true };
    } catch {
      // ignora
    }
    return { ok: false, motivo: 'falhou' };
  }
}
