import type { PreferenciaComunicado } from "../comum/preferenciaComunicado";

/**
 * Seção do popup com a opção de pular o comunicado exibido após o login.
 *
 * @example
 * await new PainelComunicado(preferencia, caixaDeSelecao).iniciar();
 */
export class PainelComunicado {
  private readonly preferencia: PreferenciaComunicado;
  private readonly caixaPular: HTMLInputElement;

  constructor(
    preferencia: PreferenciaComunicado,
    caixaPular: HTMLInputElement,
  ) {
    this.preferencia = preferencia;
    this.caixaPular = caixaPular;
  }

  async iniciar(): Promise<void> {
    this.caixaPular.checked = await this.preferencia.lerPular();
    this.caixaPular.addEventListener(
      "change",
      () => void this.preferencia.salvarPular(this.caixaPular.checked),
    );
  }
}
