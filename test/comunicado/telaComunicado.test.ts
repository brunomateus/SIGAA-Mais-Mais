import { describe, expect, it } from "vitest";
import { PreferenciaComunicado } from "../../src/comum/preferenciaComunicado";
import {
  encontrarBotaoContinuar,
  tratarComunicado,
} from "../../src/comunicado/telaComunicado";
import { AnunciadorFalso } from "../fakes/AnunciadorFalso";
import { ArmazenamentoEmMemoria } from "../fakes/ArmazenamentoEmMemoria";
import { ContinuacaoFalsa } from "../fakes/ContinuacaoFalsa";

// Estrutura de telaAvisoLogon.jsf: o comunicado (uma imagem) e o botão abaixo dele
function montarComunicado(rotuloDoBotao = "Continuar &gt;&gt;"): Document {
  const documento =
    document.implementation.createHTMLDocument("telaAvisoLogon.jsf");
  documento.body.innerHTML = `
    <main id="conteudo">
      <form id="j_id_jsp_1_1" method="post" action="/sigaa/telaAvisoLogon.jsf">
        <h2>Comunicado</h2>
        <p><a href="#"><img alt="comunicado" /></a></p>
        <div><input type="submit" name="j_id_jsp_1_1:j_id_jsp_1_2" value="${rotuloDoBotao}" /></div>
      </form>
    </main>`;
  return documento;
}

async function chegarNoComunicado(
  pular: boolean,
  documento = montarComunicado(),
) {
  const preferencia = new PreferenciaComunicado(new ArmazenamentoEmMemoria());
  await preferencia.salvarPular(pular);
  const anunciador = new AnunciadorFalso();
  const continuacao = new ContinuacaoFalsa();
  await tratarComunicado({
    documento,
    preferencia,
    anunciarTransicao: anunciador.anunciar,
    continuar: continuacao.continuar,
  });
  return { documento, anunciador, continuacao };
}

describe("encontrarBotaoContinuar", () => {
  it("encontra o botão Continuar do comunicado", () => {
    expect(encontrarBotaoContinuar(montarComunicado())?.name).toBe(
      "j_id_jsp_1_1:j_id_jsp_1_2",
    );
  });

  it("ignora telas sem o botão Continuar", () => {
    expect(encontrarBotaoContinuar(montarComunicado("Voltar"))).toBeUndefined();
  });
});

describe("tratarComunicado", () => {
  it("continua sozinho, com transição, quando o docente escolheu pular", async () => {
    const { documento, anunciador, continuacao } =
      await chegarNoComunicado(true);
    expect(anunciador.mensagens).toEqual(["Continuando…"]);
    expect(continuacao.botoes).toEqual([encontrarBotaoContinuar(documento)]);
  });

  it("sem a opção, mostra o comunicado e repete o Continuar no topo", async () => {
    const { documento, anunciador, continuacao } =
      await chegarNoComunicado(false);
    expect(continuacao.botoes).toEqual([]);
    expect(anunciador.mensagens).toEqual([]);
    const noTopo = documento.querySelector("form")?.firstElementChild;
    expect(noTopo?.id).toBe("sigga-continuar-comunicado");
  });

  it("o Continuar do topo aciona o botão original do SIGAA", async () => {
    const { documento, continuacao } = await chegarNoComunicado(false);
    documento
      .querySelector<HTMLButtonElement>("#sigga-continuar-comunicado")
      ?.click();
    expect(continuacao.botoes).toEqual([encontrarBotaoContinuar(documento)]);
  });

  it("não faz nada numa tela sem o botão Continuar", async () => {
    const { documento, continuacao } = await chegarNoComunicado(
      true,
      montarComunicado("Voltar"),
    );
    expect(continuacao.botoes).toEqual([]);
    expect(documento.getElementById("sigga-continuar-comunicado")).toBeNull();
  });
});
