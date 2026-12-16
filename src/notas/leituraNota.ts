/** O que uma célula da planilha de notas diz sobre uma nota. */
export type LeituraDeNota =
  | { tipo: "vazia" }
  | { tipo: "valida"; nota: string }
  | { tipo: "invalida"; motivo: string };

const PADRAO_NOTA = /^(\d{1,2})(?:[.,](\d+))?$/;

/**
 * Lê uma nota da planilha no formato do SIGAA ("7,5"): aceita vírgula ou ponto e
 * trunca em uma casa decimal. O corte é feito no texto, pois em ponto flutuante
 * 7,3 × 10 vale 72,999… e um corte numérico daria 7,2. Notas acima de
 * `notaMaxima` (10, ou a de uma tarefa) são inválidas.
 *
 * @example
 * lerNota("7.39"); // { tipo: "valida", nota: "7,3" }
 * lerNota("3", 2.5); // { tipo: "invalida", motivo: "\"3\" passa de 2,5" }
 */
export function lerNota(texto: string, notaMaxima = 10): LeituraDeNota {
  const limpo = texto.trim();
  if (limpo === "") return { tipo: "vazia" };
  const maxima = formatarNumero(notaMaxima);
  const exemplo = notaMaxima >= 7.5 ? "7,5" : maxima;
  const partes = PADRAO_NOTA.exec(limpo);
  if (!partes)
    return {
      tipo: "invalida",
      motivo: `"${limpo}" não é uma nota; esperado um número de 0 a ${maxima}, como ${exemplo}`,
    };
  const [, inteiro, decimais = "0"] = partes;
  // Compara o valor completo: "10,05" passa de 10, embora truncado fosse "10,0"
  if (Number(`${inteiro}.${decimais}`) > notaMaxima)
    return { tipo: "invalida", motivo: `"${limpo}" passa de ${maxima}` };
  return { tipo: "valida", nota: `${Number(inteiro)},${decimais[0]}` };
}

// 10 → "10"; 2.5 → "2,5"
function formatarNumero(valor: number): string {
  return String(valor).replace(".", ",");
}

/**
 * Valor de um campo do SIGAA no mesmo formato de `lerNota`, para comparar.
 *
 * @example
 * normalizarValorDoCampo("7"); // "7,0"
 */
export function normalizarValorDoCampo(valor: string): string {
  const leitura = lerNota(valor);
  return leitura.tipo === "valida" ? leitura.nota : valor.trim();
}
