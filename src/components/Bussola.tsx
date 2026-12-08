
import { StyleSheet, Text, View } from 'react-native';

import type { EstadoBussola } from '../hooks/useBussola';
import { cores } from '../styles/cores';
import { direcao } from '../utils/formatar';

type Props = { rumo: number | null; estado: EstadoBussola };

const TAMANHO = 180;
const PONTOS = [
  { rotulo: 'N', angulo: 0 },
  { rotulo: 'L', angulo: 90 },
  { rotulo: 'S', angulo: 180 },
  { rotulo: 'O', angulo: 270 },
];

export function Bussola({ rumo, estado }: Props) {
  if (estado === 'indisponivel') {
    return (
      <View style={[styles.caixa, styles.aviso]}>
        <Text style={styles.avisoTitulo}>Bússola indisponível</Text>
        <Text style={styles.avisoTexto}>
          Este aparelho não tem magnetômetro (ou ele não respondeu). Em emuladores o sensor não
          funciona. Você ainda pode salvar: o rumo ficará como “sem bússola”.
        </Text>
      </View>
    );
  }

  const graus = rumo ?? 0;

  return (
    <View style={styles.caixa}>
      <View style={styles.marcador} />
      <View style={[styles.rosa, { transform: [{ rotate: `${-graus}deg` }] }]}>
        {PONTOS.map((p) => (
          <View
            key={p.rotulo}
            style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${p.angulo}deg` }] }]}
          >
            <Text style={[styles.ponto, p.rotulo === 'N' && styles.pontoNorte]}>{p.rotulo}</Text>
          </View>
        ))}
        {/* agulha: a metade marrom-avermelhada aponta para o norte */}
        <View style={styles.agulha}>
          <View style={styles.agulhaNorte} />
          <View style={styles.agulhaSul} />
        </View>
      </View>

      <Text style={styles.leitura}>
        {rumo === null ? 'Lendo sensor…' : `${Math.round(graus)}° ${direcao(graus)}`}
      </Text>
      <Text style={styles.dica}>Segure o celular na horizontal, com a tela para cima.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caixa: {
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: cores.superficie,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  marcador: {
    width: 0,
    height: 0,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderTopWidth: 14,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: cores.primaria,
    marginBottom: 4,
  },
  rosa: {
    width: TAMANHO,
    height: TAMANHO,
    borderRadius: TAMANHO / 2,
    borderWidth: 3,
    borderColor: cores.primaria,
    backgroundColor: cores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ponto: {
    position: 'absolute',
    top: 6,
    alignSelf: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: cores.texto,
  },
  pontoNorte: { color: cores.perigo },
  agulha: { alignItems: 'center' },
  agulhaNorte: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderBottomWidth: (TAMANHO - 70) / 2,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: cores.perigo,
  },
  agulhaSul: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: (TAMANHO - 70) / 2,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: cores.neutro,
  },
  leitura: { marginTop: 10, fontSize: 26, fontWeight: '700', color: cores.texto },
  dica: { fontSize: 12, color: cores.textoSecundario, marginTop: 2 },
  aviso: { padding: 16, alignItems: 'flex-start', backgroundColor: cores.avisoFundo },
  avisoTitulo: { fontWeight: '700', color: cores.texto, marginBottom: 4 },
  avisoTexto: { color: cores.textoSecundario },
});
