
import { useFocusEffect } from 'expo-router';
import { Magnetometer } from 'expo-sensors';
import { useCallback, useRef, useState } from 'react';

export type EstadoBussola = 'verificando' | 'ativa' | 'indisponivel';


export function calcularRumo(x: number, y: number): number {
  const graus = Math.atan2(y, x) * (180 / Math.PI);
  return (graus - 90 + 360) % 360;
}

export function useBussola() {
  const [rumo, setRumo] = useState<number | null>(null);
  const [estado, setEstado] = useState<EstadoBussola>('verificando');

  const rumoAtual = useRef<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelado = false;
      let assinatura: { remove: () => void } | null = null;

      (async () => {
        try {
          const disponivel = await Magnetometer.isAvailableAsync();
          if (cancelado) return;
          if (!disponivel) {
            setEstado('indisponivel');
            rumoAtual.current = null;
            setRumo(null);
            return;
          }
          Magnetometer.setUpdateInterval(200); // 5 leituras por segundo
          assinatura = Magnetometer.addListener(({ x, y }) => {
            const graus = calcularRumo(x, y);
            rumoAtual.current = graus;
            setRumo(graus);
          });
          setEstado('ativa');
        } catch (erro) {
          console.warn('Magnetômetro indisponível', erro);
          if (!cancelado) setEstado('indisponivel');
        }
      })();

      return () => {
        // limpar ao sair da tela
        cancelado = true;
        assinatura?.remove();
        assinatura = null;
      };
    }, [])
  );

  return { rumo, estado, rumoAtual };
}
