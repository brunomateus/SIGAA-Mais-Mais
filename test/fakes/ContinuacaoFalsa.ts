/** Registra os botões "Continuar" acionados, no lugar do clique que envia o formulário. */
export class ContinuacaoFalsa {
  readonly botoes: HTMLInputElement[] = [];

  readonly continuar = (botao: HTMLInputElement): void => {
    this.botoes.push(botao);
  };
}
