import { criarBotaoAtalho } from "../comum/barraAtalhosTurma";
import type { PreferenciaComunicado } from "../comum/preferenciaComunicado";
import { normalizarRotulo } from "../comum/texto";
import type { AnunciadorDeTransicao } from "../comum/transicao";

export interface DependenciasComunicado {
  documento: Document;
  preferencia: PreferenciaComunicado;
  anunciarTransicao: AnunciadorDeTransicao;
  /** Aciona o "Continuar >>" do SIGAA (ex.: `botao.click()`). */
  continuar: (botao: HTMLInputElement) => void;
}

const ID_CONTINUAR_NO_TOPO = "sigga-continuar-comunicado";

/**
 * Localiza o botão "Continuar >>" do comunicado; sem ele, a tela não é um comunicado.
 *
 * @example
 * encontrarBotaoContinuar(document)?.value; // "Continuar >>"
 */
export function encontrarBotaoContinuar(
  documento: Document,
): HTMLInputElement | undefined {
  const botoes = documento.querySelectorAll<HTMLInputElement>(
    '#conteudo form input[type="submit"]',
  );
  return [...botoes].find((botao) =>
    normalizarRotulo(botao.value).startsWith("continuar"),
  );
}

/**
 * Na tela de comunicado após o login, continua sozinho se o docente escolheu
 * pular comunicados; senão, repete o botão Continuar acima do comunicado, que
 * costuma ser uma imagem grande que empurra o botão original para baixo.
 *
 * @example
 * await tratarComunicado({ documento: document, preferencia, anunciarTransicao, continuar });
 */
export async function tratarComunicado(
  dependencias: DependenciasComunicado,
): Promise<void> {
  const { documento, preferencia, anunciarTransicao, continuar } = dependencias;
  const botao = encontrarBotaoContinuar(documento);
  if (!botao) return;
  if (!(await preferencia.lerPular())) {
    inserirContinuarNoTopo(documento, botao, continuar);
    return;
  }
  anunciarTransicao("Continuando…");
  continuar(botao);
}

function inserirContinuarNoTopo(
  documento: Document,
  botao: HTMLInputElement,
  continuar: (botao: HTMLInputElement) => void,
): void {
  if (documento.getElementById(ID_CONTINUAR_NO_TOPO)) return;
  const atalho = criarBotaoAtalho(documento, "Continuar >>", "principal", () =>
    continuar(botao),
  );
  atalho.id = ID_CONTINUAR_NO_TOPO;
  atalho.style.margin = "8px 0 12px";
  botao.form?.prepend(atalho);
}
