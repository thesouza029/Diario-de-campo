import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Botao } from '../components/Botao';
import { carregarRegistros } from '../storage/registros';
import { cores } from '../styles/cores';
import type { Registro } from '../types/registro';
import { formatarData, formatarRumo } from '../utils/formatar';

type Filtro = 'todos' | 'hoje' | '7dias' | '30dias';
const FILTROS: { chave: Filtro; rotulo: string }[] = [
  { chave: 'todos', rotulo: 'Todos' },
  { chave: 'hoje', rotulo: 'Hoje' },
  { chave: '7dias', rotulo: '7 dias' },
  { chave: '30dias', rotulo: '30 dias' },
];

function inicioDoFiltro(filtro: Filtro): number {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dia = 24 * 60 * 60 * 1000;
  switch (filtro) {
    case 'hoje':
      return hoje.getTime() / 1000;
    case '7dias':
      return (hoje.getTime() - 6 * dia) / 1000;
    case '30dias':
      return (hoje.getTime() - 29 * dia) / 1000;
    default:
      return 0;
  }
}

export default function Lista() {
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const insets = useSafeAreaInsets();


  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      carregarRegistros().then((lista) => {
        if (ativo) {
          setRegistros(lista);
          setCarregando(false);
        }
      });
      return () => {
        ativo = false;
      };
    }, [])
  );

  const visiveis = useMemo(() => {
    const inicio = inicioDoFiltro(filtro);
    return registros.filter((r) => r.criado_em >= inicio);
  }, [registros, filtro]);

  if (carregando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={cores.primaria} />
      </View>
    );
  }

  return (
    <View style={[styles.tela, { paddingBottom: insets.bottom + 12 }]}>
      {registros.length > 0 && (
        <View style={styles.filtros}>
          {FILTROS.map((f) => (
            <Pressable
              key={f.chave}
              onPress={() => setFiltro(f.chave)}
              style={[styles.chip, filtro === f.chave && styles.chipAtivo]}
            >
              <Text style={[styles.chipTexto, filtro === f.chave && styles.chipTextoAtivo]}>
                {f.rotulo}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <FlatList
        data={visiveis}
        keyExtractor={(item) => item.id}
        contentContainerStyle={visiveis.length === 0 ? styles.listaVazia : styles.lista}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <View style={styles.vazio}>
            <Text style={styles.vazioTitulo}>
              {registros.length === 0 ? 'Nenhum registro ainda' : 'Nada neste período'}
            </Text>
            <Text style={styles.vazioTexto}>
              {registros.length === 0
                ? 'Toque em “Novo registro” para fotografar uma ocorrência. A foto será salva com a data, a posição e o rumo.'
                : 'Não há registros no período escolhido. Troque o filtro para ver os outros.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/registro/[id]', params: { id: item.id } })}
            style={({ pressed }) => [styles.item, pressed && { opacity: 0.85 }]}
          >
            <Image source={{ uri: item.foto }} style={styles.miniatura} resizeMode="cover" />
            <View style={styles.itemTexto}>
              <Text style={styles.itemTitulo} numberOfLines={2}>
                {item.titulo}
              </Text>
              <Text style={styles.itemData}>{formatarData(item.criado_em)}</Text>
              <Text style={styles.itemExtra}>
                {item.origem === 'camera' ? 'Câmera' : 'Galeria'} · {formatarRumo(item.rumo)}
              </Text>
            </View>
          </Pressable>
        )}
      />

      <Botao
        titulo="+ Novo registro"
        onPress={() => router.push('/novo')}
        estilo={{ marginHorizontal: 16 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  filtros: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.superficie,
  },
  chipAtivo: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  chipTexto: { color: cores.texto, fontSize: 13 },
  chipTextoAtivo: { color: '#fff', fontWeight: '700' },
  lista: { padding: 16 },
  listaVazia: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  vazio: { alignItems: 'center' },
  vazioTitulo: { fontSize: 18, fontWeight: '700', color: cores.texto, marginBottom: 6 },
  vazioTexto: { textAlign: 'center', color: cores.textoSecundario, lineHeight: 20 },
  item: {
    flexDirection: 'row',
    backgroundColor: cores.superficie,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  miniatura: { width: 72, height: 72, borderRadius: 8, backgroundColor: cores.borda },
  itemTexto: { flex: 1, marginLeft: 12, justifyContent: 'center' },
  itemTitulo: { fontSize: 16, fontWeight: '700', color: cores.texto },
  itemData: { color: cores.textoSecundario, marginTop: 2 },
  itemExtra: { color: cores.textoSecundario, fontSize: 12, marginTop: 2 },
});
