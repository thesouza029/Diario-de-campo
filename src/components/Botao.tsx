import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';

import { cores } from '../styles/cores';

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: 'primario' | 'secundario' | 'perigo';
  desabilitado?: boolean;
  carregando?: boolean;
  estilo?: ViewStyle;
};

export function Botao({
  titulo,
  onPress,
  variante = 'primario',
  desabilitado,
  carregando,
  estilo,
}: Props) {
  const inativo = desabilitado || carregando;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inativo}
      style={({ pressed }) => [
        styles.base,
        styles[variante],
        pressed && { opacity: 0.8 },
        inativo && { opacity: 0.5 },
        estilo,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={variante === 'secundario' ? cores.primaria : '#fff'} />
      ) : (
        <Text style={[styles.texto, variante === 'secundario' && styles.textoSecundario]}>
          {titulo}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 0, // botões quadrados
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  primario: { backgroundColor: cores.primaria },
  secundario: { backgroundColor: cores.primariaClara, borderWidth: 1, borderColor: cores.primaria },
  perigo: { backgroundColor: cores.perigo },
  texto: { color: '#fff', fontWeight: '700', fontSize: 15 },
  textoSecundario: { color: cores.primaria },
});
