import { afterEach, describe, expect, it } from "vitest";
import { PreferenciaComunicado } from "../../src/comum/preferenciaComunicado";
import { PainelComunicado } from "../../src/popup/painelComunicado";
import { ArmazenamentoEmMemoria } from "../fakes/ArmazenamentoEmMemoria";
import { aguardarTarefasPendentes } from "../suporte/paginaVinculos";

async function abrirPainel(pularSalvo?: boolean) {
  const preferencia = new PreferenciaComunicado(new ArmazenamentoEmMemoria());
  if (pularSalvo !== undefined) await preferencia.salvarPular(pularSalvo);
  const caixa = document.createElement("input");
  caixa.type = "checkbox";
  // Fora do documento, o clique num checkbox não dispara "change" (especificação HTML)
  document.body.appendChild(caixa);
  await new PainelComunicado(preferencia, caixa).iniciar();
  return { preferencia, caixa };
}

describe("PainelComunicado", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("abre desmarcada por padrão", async () => {
    const { caixa } = await abrirPainel();
    expect(caixa.checked).toBe(false);
  });

  it("reflete a preferência salva", async () => {
    const { caixa } = await abrirPainel(true);
    expect(caixa.checked).toBe(true);
  });

  it("salva a escolha ao marcar ou desmarcar", async () => {
    const { preferencia, caixa } = await abrirPainel();
    caixa.click();
    await aguardarTarefasPendentes();
    expect(await preferencia.lerPular()).toBe(true);
    caixa.click();
    await aguardarTarefasPendentes();
    expect(await preferencia.lerPular()).toBe(false);
  });
});
