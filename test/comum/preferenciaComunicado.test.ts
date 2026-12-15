import { describe, expect, it } from "vitest";
import { PreferenciaComunicado } from "../../src/comum/preferenciaComunicado";
import { ArmazenamentoEmMemoria } from "../fakes/ArmazenamentoEmMemoria";

describe("PreferenciaComunicado", () => {
  it("mostra o comunicado por padrão quando nada foi salvo", async () => {
    const preferencia = new PreferenciaComunicado(new ArmazenamentoEmMemoria());
    expect(await preferencia.lerPular()).toBe(false);
  });

  it("lê de volta a escolha salva", async () => {
    const preferencia = new PreferenciaComunicado(new ArmazenamentoEmMemoria());
    await preferencia.salvarPular(true);
    expect(await preferencia.lerPular()).toBe(true);
  });

  it("não pula quando o valor salvo não é booleano", async () => {
    const armazenamento = new ArmazenamentoEmMemoria();
    await armazenamento.gravar("pular_comunicado_pos_login", "sim");
    expect(await new PreferenciaComunicado(armazenamento).lerPular()).toBe(
      false,
    );
  });
});
