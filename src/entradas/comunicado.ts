// Content script de telaAvisoLogon.jsf: o comunicado do SIGAA exibido após a escolha do vínculo
import { ArmazenamentoChrome } from "../comum/armazenamento";
import { PreferenciaComunicado } from "../comum/preferenciaComunicado";
import { mostrarTransicao } from "../comum/transicao";
import { tratarComunicado } from "../comunicado/telaComunicado";

void tratarComunicado({
  documento: document,
  preferencia: new PreferenciaComunicado(
    new ArmazenamentoChrome(chrome.storage.local),
  ),
  anunciarTransicao: (mensagem) => void mostrarTransicao(document, mensagem),
  // O clique nativo envia o formulário com o nome do botão, como o SIGAA espera
  continuar: (botao) => botao.click(),
});
