
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Botao } from '../../components/Botao';
import { buscarRegistro, excluirRegistro } from '../../storage/registros';
import { cores } from '../../styles/cores';
import type { Registro } from '../../types/registro';
import {
  formatarCoordenada,
  formatarData,
  formatarPrecisao,
  formatarRumoExtenso,
} from '../../utils/formatar';

function Campo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View style={styles.campo}>
      <Text style={styles.campoRotulo}>{rotulo}</Text>
      <Text style={styles.campoValor}>{valor}</Text>
    </View>
  );
}

export default function Detalhe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [registro, setRegistro] = useState<Registro | null | undefined>(undefined);
  const [excluindo, setExcluindo] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    buscarRegistro(String(id)).then((r) => setRegistro(r ?? null));
  }, [id]);

  function confirmarExclusao() {
    Alert.alert(
      'Excluir registro?',
      'O registro e a foto serão apagados deste aparelho. Essa ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            setExcluindo(true);
            try {
              await excluirRegistro(String(id));
              router.back();
            } catch (erro) {
              console.warn('Falha ao excluir', erro);
              Alert.alert('Ops', 'Não foi possível excluir o registro.');
              setExcluindo(false);
            }
          },
        },
      ]
    );
  }

  if (registro === undefined) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={cores.primaria} />
      </View>
    );
  }

  if (registro === null) {
    return (
      <View style={styles.centro}>
        <Text style={styles.naoEncontrado}>Registro não encontrado.</Text>
        <Botao titulo="Voltar" onPress={() => router.back()} estilo={{ marginTop: 12 }} />
      </View>
    );
  }

  const temPosicao = registro.latitude !== null && registro.longitude !== null;

  return (
    <ScrollView contentContainerStyle={[styles.conteudo, { paddingBottom: insets.bottom + 24 }]}>
      <Stack.Screen options={{ title: registro.titulo }} />
      <Image source={{ uri: registro.foto }} style={styles.foto} resizeMode="contain" />

      <Text style={styles.titulo}>{registro.titulo}</Text>
      <Text style={styles.subtitulo}>
        {registro.origem === 'camera' ? 'Foto da câmera' : 'Foto da galeria'}
      </Text>

      <View style={styles.cartao}>
        <Campo rotulo="Data e hora" valor={formatarData(registro.criado_em)} />
        <Campo rotulo="Latitude" valor={formatarCoordenada(registro.latitude)} />
        <Campo rotulo="Longitude" valor={formatarCoordenada(registro.longitude)} />
        <Campo rotulo="Precisão" valor={formatarPrecisao(registro.precisao)} />
        <Campo rotulo="Rumo" valor={formatarRumoExtenso(registro.rumo)} />
        {!temPosicao && (
          <Text style={styles.nota}>A localização não estava disponível quando o registro foi salvo.</Text>
        )}
        <Text style={styles.nota}>
          {registro.origem === 'galeria'
            ? 'Posição e rumo: dados do momento do registro (não de quando a foto foi tirada).'
            : 'Rumo lido ao tirar a foto; posição: dados do momento do registro.'}
        </Text>
        <Text style={styles.nota}>Rumo em relação ao norte magnético.</Text>
      </View>

      <Botao
        titulo="Excluir"
        variante="perigo"
        onPress={confirmarExclusao}
        carregando={excluindo}
        estilo={{ marginTop: 16 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  naoEncontrado: { color: cores.textoSecundario, fontSize: 16 },
  conteudo: { padding: 16 },
  foto: { width: '100%', aspectRatio: 3 / 4, borderRadius: 12, backgroundColor: cores.fotoFundo },
  titulo: { fontSize: 22, fontWeight: '700', color: cores.texto, marginTop: 14 },
  subtitulo: { color: cores.textoSecundario, marginBottom: 10 },
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  campo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: cores.borda,
    gap: 12,
  },
  campoRotulo: { color: cores.textoSecundario },
  campoValor: { color: cores.texto, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  nota: { marginTop: 8, fontSize: 12, color: cores.textoSecundario, fontStyle: 'italic' },
});
