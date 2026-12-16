import { normalizarRotulo } from "../comum/texto";

/** Uma tarefa de uma unidade, como o cabeçalho da tabela a mostra. */
export interface TarefaDaUnidade {
  /** A sigla exibida na coluna (ex.: "t1"); pode se repetir. */
  sigla: string;
  /** A descrição, no `title` da coluna (ex.: "Lista de exercícios"). */
  descricao: string;
}

/** Uma unidade da turma e as suas tarefas, se houver. */
export interface UnidadeDaTela {
  numero: number;
  tarefas: TarefaDaUnidade[];
}

/**
 * Uma coluna em que o docente lança nota: uma unidade sem tarefas, uma tarefa ou
 * a média de uma unidade com tarefas. A média é calculada pelo SIGAA a partir
 * das tarefas, mas também pode ser lançada: sem peso numa tarefa, o cálculo falha.
 */
export type ColunaDeNota =
  | { tipo: "unidade"; numero: number }
  | { tipo: "tarefa"; unidade: number; tarefa: TarefaDaUnidade }
  | { tipo: "media"; unidade: number };

/** Um aluno da tabela "Alunos matriculados" da tela Lançar Notas, com seus campos. */
export interface AlunoNaTela {
  matricula: string;
  nome: string;
  /** Um campo por coluna de nota, na ordem de `listarColunasDeNota`. */
  camposNota: HTMLInputElement[];
  /** Habilitado pelo SIGAA só quando a média pede avaliação final. */
  campoAvaliacaoFinal: HTMLInputElement | undefined;
}

const NOTA_MAXIMA_PADRAO = 10;

/**
 * Localiza a tabela "Alunos matriculados" da tela Lançar Notas. A tela é
 * reconhecida pelo conteúdo, pois no JSF a barra de endereço pode mostrar outra página.
 *
 * @example
 * encontrarTabelaNotas(document)?.id; // "notas-turma"
 */
export function encontrarTabelaNotas(
  documento: Document,
): HTMLTableElement | undefined {
  return [...documento.querySelectorAll("table")].find(
    (tabela) =>
      normalizarRotulo(tabela.caption?.textContent) === "alunos matriculados" &&
      tabela.querySelector('input[name^="nota_"]') !== null,
  );
}

/**
 * Lê as unidades da turma e as tarefas de cada uma, na ordem das colunas. No
 * cabeçalho, uma unidade com tarefas ocupa uma coluna por tarefa mais a da média.
 *
 * @example
 * lerUnidades(tabela); // [{ numero: 1, tarefas: [{ sigla: "t1", descricao: "Lista" }] }, { numero: 2, tarefas: [] }]
 */
export function lerUnidades(tabela: HTMLTableElement): UnidadeDaTela[] {
  const cabecalho = tabela.tHead;
  const marcadores = [
    ...(cabecalho?.querySelectorAll<HTMLInputElement>("input.unidade-tmp") ??
      []),
  ];
  const tarefas = [
    ...(cabecalho?.querySelectorAll<HTMLInputElement>("input.aval-tmp") ?? []),
  ].map(lerTarefa);
  return marcadores.map((marcador) => {
    const colunas = marcador.closest("th")?.colSpan ?? 1;
    const quantidade = colunas > 1 ? colunas - 1 : 0;
    return {
      numero: Number(marcador.value),
      tarefas: tarefas.splice(0, quantidade),
    };
  });
}

function lerTarefa(marcador: HTMLInputElement): TarefaDaUnidade {
  const coluna = marcador.closest("th");
  return {
    sigla: (coluna?.textContent ?? "").trim().replace(/\s+/g, " "),
    descricao: (coluna?.title ?? "").trim().replace(/\s+/g, " "),
  };
}

/**
 * As colunas em que o docente lança nota: as tarefas e a média no lugar da
 * unidade que tem tarefas. A média vem depois delas, como na tela.
 *
 * @example
 * listarColunasDeNota(lerUnidades(tabela)).length; // 4: t1, t2, média, Unid. 2
 */
export function listarColunasDeNota(unidades: UnidadeDaTela[]): ColunaDeNota[] {
  return unidades.flatMap(({ numero, tarefas }): ColunaDeNota[] =>
    tarefas.length === 0
      ? [{ tipo: "unidade", numero }]
      : [
          ...tarefas.map((tarefa): ColunaDeNota => ({
            tipo: "tarefa",
            unidade: numero,
            tarefa,
          })),
          { tipo: "media", unidade: numero },
        ],
  );
}

/**
 * Lê os alunos da tabela com os campos de nota de cada um, alinhados às colunas
 * de `listarColunasDeNota(unidades)`.
 *
 * @example
 * listarAlunosNaTela(tabela, lerUnidades(tabela))[0]?.camposNota.length; // 3
 */
export function listarAlunosNaTela(
  tabela: HTMLTableElement,
  unidades: UnidadeDaTela[],
): AlunoNaTela[] {
  const linhas = tabela.querySelectorAll<HTMLTableRowElement>(
    'tbody tr[id^="linha_"]',
  );
  return [...linhas].map((linha) => ({
    matricula: normalizarMatricula(linha.cells[0]?.textContent ?? ""),
    nome: lerNome(linha.cells[1]),
    camposNota: separarCampos(linha, unidades),
    campoAvaliacaoFinal:
      linha.querySelector<HTMLInputElement>("input.recuperacao") ?? undefined,
  }));
}

// Na linha, os campos das tarefas (aval_) vêm antes do campo da sua unidade (nota_),
// que numa unidade com tarefas é a média
function separarCampos(
  linha: HTMLTableRowElement,
  unidades: UnidadeDaTela[],
): HTMLInputElement[] {
  const deTarefa = [
    ...linha.querySelectorAll<HTMLInputElement>('input[name^="aval_"]'),
  ];
  const deUnidade = [
    ...linha.querySelectorAll<HTMLInputElement>('input[name^="nota_"]'),
  ];
  return unidades.flatMap(({ tarefas }, indice) => {
    const campoDaUnidade = deUnidade[indice];
    return [
      ...deTarefa.splice(0, tarefas.length),
      ...(campoDaUnidade ? [campoDaUnidade] : []),
    ];
  });
}

/**
 * Nota máxima aceita pelo campo, a mesma que o SIGAA confere ao sair dele.
 *
 * @example
 * lerNotaMaxima(campoDeTarefa); // 2.5, de onblur="verificaNotaMaior(this, 2.5)"
 */
export function lerNotaMaxima(campo: HTMLInputElement | undefined): number {
  const verificacao = /verificaNotaMaior\(this,\s*([\d.]+)\)/.exec(
    campo?.getAttribute("onblur") ?? "",
  );
  const maxima = Number(verificacao?.[1]);
  return maxima > 0 ? maxima : NOTA_MAXIMA_PADRAO;
}

// Só o primeiro texto da célula: depois dele vêm os indicadores de necessidades especiais
function lerNome(celula: HTMLTableCellElement | undefined): string {
  const texto = [...(celula?.childNodes ?? [])].find(
    (no) => no.nodeType === Node.TEXT_NODE && no.textContent?.trim(),
  );
  return texto?.textContent?.trim().replace(/\s+/g, " ") ?? "";
}

/**
 * Matrícula só com dígitos e sem zeros à esquerda, que planilhas costumam
 * perder ao tratar a matrícula como número.
 *
 * @example
 * normalizarMatricula(" 0512345 "); // "512345"
 */
export function normalizarMatricula(texto: string): string {
  return texto.replace(/\D/g, "").replace(/^0+/, "");
}
