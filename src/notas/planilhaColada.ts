import { normalizarRotulo } from "../comum/texto";
import { lerCelulasColadas } from "./celulasColadas";
import { normalizarMatricula, type ColunaDeNota } from "./telaLancarNotas";

/** A planilha de notas colada, já com a coluna de matrículas identificada. */
export interface PlanilhaColada {
  cabecalho: string[] | undefined;
  linhas: string[][];
  colunaMatricula: number;
  quantidadeColunas: number;
}

/** Coluna da planilha escolhida para cada coluna de nota do SIGAA (na mesma ordem) e para a avaliação final. */
export interface AssociacaoDeColunas {
  colunas: (number | undefined)[];
  avaliacaoFinal: number | undefined;
}

// "Unid. 1", "Unidade 1", "U1", "N1", "Nota 1", "AP1", "AV 1"… depois de normalizados
const PADRAO_UNIDADE = /^(?:unid(?:ade)?|u|n|nota|ap|av|avaliacao)0*(\d+)$/;
const PADRAO_AVALIACAO_FINAL =
  /^(?:af|avaliacaofinal|notafinal|nf|final|recuperacao|rec)$/;

/**
 * Interpreta o texto colado: acha a coluna de matrículas (a que mais bate com a
 * turma) e decide se a primeira linha é cabeçalho. Sem coluna de matrículas da
 * turma, devolve `undefined`.
 *
 * @example
 * interpretarPlanilhaColada("Matrícula\tU1\n512345\t7,5", new Set(["512345"]))?.colunaMatricula; // 0
 */
export function interpretarPlanilhaColada(
  texto: string,
  matriculasDaTurma: ReadonlySet<string>,
): PlanilhaColada | undefined {
  const celulas = lerCelulasColadas(texto);
  const quantidadeColunas = Math.max(
    0,
    ...celulas.map((linha) => linha.length),
  );
  const colunaMatricula = acharColunaMatricula(
    celulas,
    quantidadeColunas,
    matriculasDaTurma,
  );
  if (colunaMatricula === undefined) return undefined;
  const primeira = celulas[0] ?? [];
  const temCabecalho = !matriculasDaTurma.has(
    normalizarMatricula(primeira[colunaMatricula] ?? ""),
  );
  return {
    cabecalho: temCabecalho ? primeira : undefined,
    linhas: temCabecalho ? celulas.slice(1) : celulas,
    colunaMatricula,
    quantidadeColunas,
  };
}

function acharColunaMatricula(
  celulas: string[][],
  quantidadeColunas: number,
  matriculasDaTurma: ReadonlySet<string>,
): number | undefined {
  const acertos = Array.from(
    { length: quantidadeColunas },
    (_, coluna) =>
      celulas.filter((linha) =>
        matriculasDaTurma.has(normalizarMatricula(linha[coluna] ?? "")),
      ).length,
  );
  const maior = Math.max(0, ...acertos);
  return maior === 0 ? undefined : acertos.indexOf(maior);
}

/**
 * Nome exibido de uma coluna: o cabeçalho, ou "Coluna A", "Coluna B"… sem ele.
 *
 * @example
 * rotularColuna(planilhaSemCabecalho, 1); // "Coluna B"
 */
export function rotularColuna(
  planilha: PlanilhaColada,
  coluna: number,
): string {
  const titulo = planilha.cabecalho?.[coluna]?.trim();
  return titulo ? titulo : `Coluna ${letraDaColuna(coluna)}`;
}

// 0 → A, 25 → Z, 26 → AA, como nas planilhas
function letraDaColuna(coluna: number): string {
  const letra = String.fromCharCode(65 + (coluna % 26));
  return coluna < 26
    ? letra
    : letraDaColuna(Math.floor(coluna / 26) - 1) + letra;
}

/**
 * Sugere a coluna da planilha para cada coluna de nota e para a avaliação final,
 * pelo cabeçalho. Uma unidade, ou a média de uma unidade com tarefas, casa com
 * "Unid. 1", "U1", "N1"…; uma tarefa, com a
 * sua sigla (se nenhuma outra tarefa a usa) ou a sua descrição. Uma coluna da
 * planilha que casaria com mais de um destino não é sugerida. Sem cabeçalho,
 * nada é sugerido.
 *
 * @example
 * sugerirAssociacao(planilha, colunasDeNota); // { colunas: [1, 2], avaliacaoFinal: 3 }
 */
export function sugerirAssociacao(
  planilha: PlanilhaColada,
  colunas: ColunaDeNota[],
): AssociacaoDeColunas {
  const titulos = (planilha.cabecalho ?? []).map((titulo, coluna) =>
    coluna === planilha.colunaMatricula ? "" : compactar(titulo),
  );
  const procurar = (casa: (titulo: string) => boolean): number | undefined => {
    const coluna = titulos.findIndex((titulo) => titulo !== "" && casa(titulo));
    return coluna === -1 ? undefined : coluna;
  };
  const casamentos = [
    ...colunas.map((coluna) => casamentoDaColuna(coluna, colunas)),
    (titulo: string) => PADRAO_AVALIACAO_FINAL.test(titulo),
  ];
  const sugestoes = descartarRepetidas(casamentos.map(procurar));
  return {
    colunas: sugestoes.slice(0, colunas.length),
    avaliacaoFinal: sugestoes[colunas.length],
  };
}

function casamentoDaColuna(
  coluna: ColunaDeNota,
  todas: ColunaDeNota[],
): (titulo: string) => boolean {
  // Numa unidade com tarefas, "U1" é a média dela; "Média" sozinho seria ambíguo
  if (coluna.tipo !== "tarefa") {
    const numero = coluna.tipo === "unidade" ? coluna.numero : coluna.unidade;
    return (titulo) => Number(PADRAO_UNIDADE.exec(titulo)?.[1]) === numero;
  }
  const nomes = [coluna.tarefa.sigla, coluna.tarefa.descricao]
    .map(compactar)
    .filter((nome) => nome !== "" && ehNomeUnico(nome, todas));
  return (titulo) => nomes.includes(titulo);
}

// Os dois "t1" de uma unidade não podem ser reconhecidos pela sigla
function ehNomeUnico(nome: string, colunas: ColunaDeNota[]): boolean {
  const usos = colunas.filter(
    (coluna) =>
      coluna.tipo === "tarefa" &&
      [coluna.tarefa.sigla, coluna.tarefa.descricao]
        .map(compactar)
        .includes(nome),
  );
  return usos.length === 1;
}

function descartarRepetidas(
  sugestoes: (number | undefined)[],
): (number | undefined)[] {
  return sugestoes.map((coluna) =>
    sugestoes.filter((outra) => outra === coluna).length > 1
      ? undefined
      : coluna,
  );
}

// "Unid. 1" → "unid1"; "Avaliação Final" → "avaliacaofinal"
function compactar(titulo: string): string {
  return normalizarRotulo(titulo).replace(/[^a-z0-9]/g, "");
}
