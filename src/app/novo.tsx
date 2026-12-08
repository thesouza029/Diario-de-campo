
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Botao } from '../components/Botao';
import { Bussola } from '../components/Bussola';
import { useBussola } from '../hooks/useBussola';
import { adicionarRegistro, copiarFotoParaApp } from '../storage/registros';
import { cores } from '../styles/cores';
import type { OrigemFoto, Registro } from '../types/registro';
import { formatarRumo } from '../utils/formatar';
import { obterPosicaoAtual, PRECISAO_RUIM_M, type Posicao } from '../utils/localizacao';
import { abrirConfiguracoes, garantirPermissao } from '../utils/permissoes';

type FotoEscolhida = {
  uri: string;
  origem: OrigemFoto;
  rumo: number | null; 
};

type Opcao<T> = { texto: string; valor: T; estilo?: 'cancel' | 'destructive' | 'default' };

function escolher<T>(titulo: string, mensagem: string, opcoes: Opcao<T>[], padrao: T): Promise<T> {
  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      mensagem,
      opcoes.map((o) => ({ text: o.texto, style: o.estilo, onPress: () => resolve(o.valor) })),
      { cancelable: true, onDismiss: () => resolve(padrao) }
    );
  });
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function NovoRegistro() {
  const { rumo, estado, rumoAtual } = useBussola();
  const [foto, setFoto] = useState<FotoEscolhida | null>(null);
  const [titulo, setTitulo] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [etapa, setEtapa] = useState('');
  const insets = useSafeAreaInsets();


  async function tirarFoto() {
    setAviso(null);
    const ok = await garantirPermissao({
      recurso: 'câmera',
      motivo: 'O Diário de campo usa a câmera para fotografar a ocorrência que você quer registrar.',
      consequencia: 'Sem ela não é possível tirar fotos, mas você ainda pode escolher uma da galeria.',
      consultar: ImagePicker.getCameraPermissionsAsync,
      solicitar: ImagePicker.requestCameraPermissionsAsync,
    });
    if (!ok) return;

    try {
      const resultado = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      if (resultado.canceled) {
        setAviso('Foto cancelada. Nada foi alterado.');
        return;
      }
     
      await esperar(400);
      setFoto({ uri: resultado.assets[0].uri, origem: 'camera', rumo: rumoAtual.current });
    } catch (erro) {
      console.warn('Falha na câmera', erro);
      Alert.alert(
        'Câmera indisponível',
        'Não foi possível abrir a câmera neste aparelho. Tente escolher uma foto da galeria.'
      );
    }
  }


  async function escolherDaGaleria() {
    setAviso(null);
    const ok = await garantirPermissao({
      recurso: 'galeria',
      motivo: 'O Diário de campo usa a galeria para você escolher uma foto já existente no aparelho.',
      consequencia: 'Sem ela não é possível escolher fotos, mas você ainda pode usar a câmera.',
      consultar: () => ImagePicker.getMediaLibraryPermissionsAsync(),
      solicitar: () => ImagePicker.requestMediaLibraryPermissionsAsync(),
    });
    if (!ok) return;

    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (resultado.canceled) {
        setAviso('Nenhuma foto escolhida. Nada foi alterado.');
        return;
      }
      // para a galeria, o rumo gravado é o do momento em que se salva
      setFoto({ uri: resultado.assets[0].uri, origem: 'galeria', rumo: null });
    } catch (erro) {
      console.warn('Falha na galeria', erro);
      Alert.alert('Galeria indisponível', 'Não foi possível abrir a galeria. Tente novamente.');
    }
  }

  function refazer() {
    if (foto?.origem === 'galeria') escolherDaGaleria();
    else tirarFoto();
  }


  async function obterPosicaoOuDecidir(): Promise<
    { seguir: true; posicao: Posicao | null; aproximada: boolean } | { seguir: false }
  > {
    while (true) {
      setEtapa('Obtendo localização…');
      const r = await obterPosicaoAtual();
      if (r.ok) return { seguir: true, posicao: r.posicao, aproximada: r.aproximada };

      const mensagens = {
        negada: {
          titulo: 'Sem acesso à localização',
          texto:
            'Você não permitiu o acesso à localização, então o registro não terá latitude e longitude. Você pode liberar nas configurações do aparelho.',
        },
        desligada: {
          titulo: 'Localização desligada',
          texto: 'O GPS do aparelho está desligado. Ative a localização e tente de novo.',
        },
        falhou: {
          titulo: 'GPS fraco',
          texto:
            'Não foi possível obter a posição a tempo (sinal de GPS fraco). Vá para um local aberto e tente de novo.',
        },
      }[r.motivo];

      const opcoes: Opcao<'tentar' | 'semPosicao' | 'config' | 'cancelar'>[] = [
        { texto: 'Cancelar', valor: 'cancelar', estilo: 'cancel' },
        r.motivo === 'negada'
          ? { texto: 'Abrir configurações', valor: 'config' }
          : { texto: 'Tentar de novo', valor: 'tentar' },
        { texto: 'Salvar sem posição', valor: 'semPosicao' },
      ];
      const decisao = await escolher(mensagens.titulo, mensagens.texto, opcoes, 'cancelar');

      if (decisao === 'semPosicao') return { seguir: true, posicao: null, aproximada: false };
      if (decisao === 'config') {
        abrirConfiguracoes();
        return { seguir: false };
      }
      if (decisao === 'cancelar') return { seguir: false };
    
    }
  }

  async function salvar() {
    if (salvando) return;
    if (!foto) {
      Alert.alert('Falta a foto', 'Tire uma foto ou escolha uma da galeria antes de salvar.');
      return;
    }
    const tituloLimpo = titulo.trim();
    if (!tituloLimpo) {
      Alert.alert('Falta o título', 'Dê um título para o registro.');
      return;
    }

    setSalvando(true);
    try {
      
      const rumoRegistro =
        foto.origem === 'camera' ? foto.rumo ?? rumoAtual.current : rumoAtual.current;

      const pos = await obterPosicaoOuDecidir();
      if (!pos.seguir) return;

      setEtapa('Copiando a foto…');
      const agora = Date.now();
      const id = String(agora);
      const caminho = await copiarFotoParaApp(foto.uri, id);

      const registro: Registro = {
        id,
        titulo: tituloLimpo,
        foto: caminho,
        origem: foto.origem,
        criado_em: Math.floor(agora / 1000),
        latitude: pos.posicao?.latitude ?? null,
        longitude: pos.posicao?.longitude ?? null,
        precisao: pos.posicao?.precisao ?? null,
        rumo: rumoRegistro,
      };

      setEtapa('Gravando…');
      await adicionarRegistro(registro);

      const precisaoRuim =
        registro.precisao !== null && registro.precisao > PRECISAO_RUIM_M;
      if (pos.aproximada || precisaoRuim) {
        Alert.alert(
          'Registro salvo',
          `O GPS estava fraco: a posição tem precisão de ± ${Math.round(
            registro.precisao ?? 0
          )} m${pos.aproximada ? ' (última posição conhecida)' : ''}.`
        );
      }
      router.back();
    } catch (erro) {
      console.warn('Falha ao salvar', erro);
      Alert.alert('Não foi possível salvar', 'Ocorreu um erro ao gravar o registro. Tente de novo.');
    } finally {
      setSalvando(false);
      setEtapa('');
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        contentContainerStyle={[styles.conteudo, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.secao}>Bússola</Text>
        <Bussola rumo={rumo} estado={estado} />

        <Text style={styles.secao}>Foto</Text>
        {foto ? (
          <View style={styles.previa}>
            <Image source={{ uri: foto.uri }} style={styles.previaImagem} resizeMode="cover" />
            <Text style={styles.previaInfo}>
              {foto.origem === 'camera'
                ? `Câmera · rumo na foto: ${formatarRumo(foto.rumo)}`
                : 'Galeria · posição e rumo serão os do momento em que você salvar'}
            </Text>
            <View style={styles.linha}>
              <Botao
                titulo={foto.origem === 'camera' ? 'Refazer foto' : 'Escolher outra'}
                variante="secundario"
                onPress={refazer}
                desabilitado={salvando}
                estilo={styles.botaoMetade}
              />
              <Botao
                titulo="Remover"
                variante="secundario"
                onPress={() => setFoto(null)}
                desabilitado={salvando}
                estilo={styles.botaoMetade}
              />
            </View>
          </View>
        ) : (
          <View style={styles.semFoto}>
            <Text style={styles.semFotoTexto}>Nenhuma foto ainda.</Text>
          </View>
        )}

        <View style={styles.linha}>
          <Botao
            titulo="Câmera"
            onPress={tirarFoto}
            desabilitado={salvando}
            estilo={styles.botaoMetade}
          />
          <Botao
            titulo="Galeria"
            onPress={escolherDaGaleria}
            desabilitado={salvando}
            estilo={styles.botaoMetade}
          />
        </View>
        {aviso && <Text style={styles.aviso}>{aviso}</Text>}

        <Text style={styles.secao}>Título</Text>
        <TextInput
          value={titulo}
          onChangeText={setTitulo}
          style={styles.input}
          maxLength={80}
          editable={!salvando}
          returnKeyType="done"
        />

        <Botao
          titulo="Salvar"
          onPress={salvar}
          carregando={salvando}
          estilo={{ marginTop: 20 }}
        />
        {salvando && etapa ? <Text style={styles.etapa}>{etapa}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  conteudo: { padding: 16 },
  secao: {
    fontSize: 13,
    fontWeight: '700',
    color: cores.textoSecundario,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 8,
  },
  linha: { flexDirection: 'row', gap: 10, marginTop: 10 },
  botaoMetade: { flex: 1 },
  previa: {
    backgroundColor: cores.superficie,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  previaImagem: { width: '100%', aspectRatio: 4 / 3, borderRadius: 8, backgroundColor: cores.borda },
  previaInfo: { marginTop: 8, color: cores.textoSecundario, fontSize: 13 },
  semFoto: {
    height: 120,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: cores.borda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  semFotoTexto: { color: cores.textoSecundario },
  aviso: { marginTop: 8, color: cores.textoSecundario, fontStyle: 'italic' },
  input: {
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: cores.texto,
  },
  etapa: { textAlign: 'center', marginTop: 8, color: cores.textoSecundario },
});
