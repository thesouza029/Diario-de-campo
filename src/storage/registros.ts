import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

import type { Registro } from '../types/registro';

const CHAVE = '@diario-de-campo/registros';

export async function carregarRegistros(): Promise<Registro[]> {
  try {
    const texto = await AsyncStorage.getItem(CHAVE);
    if (!texto) return [];
    const lista = JSON.parse(texto);
    return Array.isArray(lista) ? (lista as Registro[]) : [];
  } catch (erro) {
    console.warn('Falha ao ler os registros', erro);
    return [];
  }
}

async function gravarLista(lista: Registro[]): Promise<void> {
  await AsyncStorage.setItem(CHAVE, JSON.stringify(lista));
}

export async function buscarRegistro(id: string): Promise<Registro | undefined> {
  const lista = await carregarRegistros();
  return lista.find((r) => r.id === id);
}


export async function adicionarRegistro(registro: Registro): Promise<void> {
  const lista = await carregarRegistros();
  await gravarLista([registro, ...lista]);
}


export async function excluirRegistro(id: string): Promise<void> {
  const lista = await carregarRegistros();
  const alvo = lista.find((r) => r.id === id);
  await gravarLista(lista.filter((r) => r.id !== id));
  if (alvo) {
    try {
      const arquivo = new File(alvo.foto);
      if (arquivo.exists) arquivo.delete();
    } catch (erro) {
      console.warn('Não foi possível apagar a foto', erro);
    }
  }
}


export async function copiarFotoParaApp(uriOrigem: string, id: string): Promise<string> {
  const pasta = new Directory(Paths.document, 'fotos');
  pasta.create({ intermediates: true, idempotent: true });

  const origem = new File(uriOrigem);
  const extensao = origem.extension || '.jpg'; 
  const destino = new File(pasta, `${id}${extensao}`);
  if (destino.exists) destino.delete();

  await origem.copy(destino);
  return destino.uri;
}
