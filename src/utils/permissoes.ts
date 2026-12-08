import { Alert, Linking } from 'react-native';

type RespostaPermissao = { granted: boolean; canAskAgain: boolean };

type PedidoPermissao = {
  recurso: string; 
  motivo: string; 
  consequencia?: string; 
  consultar: () => Promise<RespostaPermissao>;
  solicitar: () => Promise<RespostaPermissao>;
  avisarSeNegada?: boolean;
};

function perguntar(titulo: string, mensagem: string, confirmar: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      mensagem,
      [
        { text: 'Agora não', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmar, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

export function abrirConfiguracoes() {
  Linking.openSettings().catch(() =>
    Alert.alert('Ops', 'Não foi possível abrir as configurações do aparelho.')
  );
}

export function avisarPermissaoNegada(recurso: string, consequencia?: string) {
  Alert.alert(
    `Sem acesso à ${recurso}`,
    `Você não permitiu o acesso à ${recurso}. ${
      consequencia ?? ''
    }\n\nPara liberar, abra as configurações do aparelho e ative a permissão para o Diário de campo.`.trim(),
    [
      { text: 'Fechar', style: 'cancel' },
      { text: 'Abrir configurações', onPress: abrirConfiguracoes },
    ]
  );
}

export async function garantirPermissao(pedido: PedidoPermissao): Promise<boolean> {
  try {
    const atual = await pedido.consultar();
    if (atual.granted) return true;

    if (atual.canAskAgain) {
      const quer = await perguntar(
        `Permitir acesso à ${pedido.recurso}?`,
        pedido.motivo,
        'Continuar'
      );
      if (!quer) return false;
      const resposta = await pedido.solicitar();
      if (resposta.granted) return true;
    }

    if (pedido.avisarSeNegada !== false) {
      avisarPermissaoNegada(pedido.recurso, pedido.consequencia);
    }
    return false;
  } catch (erro) {
    console.warn(`Erro ao pedir permissão de ${pedido.recurso}`, erro);
    Alert.alert('Ops', `Não foi possível verificar a permissão de ${pedido.recurso}.`);
    return false;
  }
}
