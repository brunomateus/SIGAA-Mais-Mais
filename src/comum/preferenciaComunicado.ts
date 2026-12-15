import type { Armazenamento } from "./armazenamento";

const CHAVE_PULAR_COMUNICADO = "pular_comunicado_pos_login";

/**
 * Preferência de pular o comunicado exibido após o login. Por padrão o comunicado
 * é mostrado: alguns trazem prazos que o docente precisa ver.
 *
 * @example
 * const preferencia = new PreferenciaComunicado(new ArmazenamentoChrome(chrome.storage.local));
 * if (await preferencia.lerPular()) continuar();
 */
export class PreferenciaComunicado {
  private readonly armazenamento: Armazenamento;

  constructor(armazenamento: Armazenamento) {
    this.armazenamento = armazenamento;
  }

  async lerPular(): Promise<boolean> {
    return (await this.armazenamento.ler(CHAVE_PULAR_COMUNICADO)) === true;
  }

  salvarPular(pular: boolean): Promise<void> {
    return this.armazenamento.gravar(CHAVE_PULAR_COMUNICADO, pular);
  }
}
