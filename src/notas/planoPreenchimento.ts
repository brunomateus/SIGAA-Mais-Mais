import { lerNota, normalizarValorDoCampo } from "./leituraNota";
import type { AssociacaoDeColunas, PlanilhaColada } from "./planilhaColada";
import {
  lerNotaMaxima,
  normalizarMatricula,
  type AlunoNaTela,
  type ColunaDeNota,
} from "./telaLancarNotas";

/** Onde a nota vai: uma coluna de nota (unidade ou tarefa) ou a avaliação final. */
export type AlvoDaNota = ColunaDeNota | { tipo: "avaliacaoFinal" };

export interface AlteracaoDeNota {
  aluno: AlunoNaTela;
  alvo: AlvoDaNota;
  campo: HTMLInputElement;
  anterior: string;
  nova: string;
  /** O texto da célula, para mostrar o truncamento ("7,39 → 7,3"). */
  original: string;
}

export interface NotaInvalida {
  aluno: AlunoNaTela;
  alvo: AlvoDaNota;
  motivo: string;
}

/** Uma unidade cuja média o SIGAA deixará em branco: alguma tarefa dela segue sem nota. */
export interface MediaEmBranco {
  aluno: AlunoNaTela;
  unidade: number;
}

/** O que o preenchimento fará e o que ficará de fora, para a prévia. */
export interface PlanoDePreenchimento {
  alteracoes: AlteracaoDeNota[];
  invalidas: NotaInvalida[];
  matriculasForaDaTurma: string[];
  matriculasRepetidas: string[];
  alunosSemLinha: AlunoNaTela[];
  mediasEmBranco: MediaEmBranco[];
}

export interface EntradaDoPlano {
  alunos: AlunoNaTela[];
  colunas: ColunaDeNota[];
  planilha: PlanilhaColada;
  associacao: AssociacaoDeColunas;
}

interface Destino {
  alvo: AlvoDaNota;
  coluna: number;
  campo: HTMLInputElement | undefined;
}

/**
 * Compara a planilha de notas com a tela e decide o que preencher. Células
 * vazias e notas iguais às do SIGAA não geram alteração; matrículas repetidas
 * na planilha não são usadas.
 *
 * @example
 * planejarPreenchimento({ alunos, unidades, planilha, associacao }).alteracoes.length; // 28
 */
export function planejarPreenchimento(
  entrada: EntradaDoPlano,
): PlanoDePreenchimento {
  const linhasPorMatricula = agruparPorMatricula(entrada.planilha);
  const doAluno = new Set(entrada.alunos.map((aluno) => aluno.matricula));
  const plano: PlanoDePreenchimento = {
    alteracoes: [],
    invalidas: [],
    matriculasForaDaTurma: [...linhasPorMatricula.keys()].filter(
      (m) => !doAluno.has(m),
    ),
    matriculasRepetidas: [...linhasPorMatricula]
      .filter(([m, linhas]) => doAluno.has(m) && linhas.length > 1)
      .map(([m]) => m),
    alunosSemLinha: entrada.alunos.filter(
      (a) => !linhasPorMatricula.has(a.matricula),
    ),
    mediasEmBranco: [],
  };
  for (const aluno of entrada.alunos) {
    const linhas = linhasPorMatricula.get(aluno.matricula);
    if (linhas?.length === 1) planejarAluno(plano, aluno, linhas[0]!, entrada);
  }
  return plano;
}

function agruparPorMatricula(
  planilha: PlanilhaColada,
): Map<string, string[][]> {
  const grupos = new Map<string, string[][]>();
  for (const linha of planilha.linhas) {
    const matricula = normalizarMatricula(
      linha[planilha.colunaMatricula] ?? "",
    );
    if (matricula === "") continue;
    grupos.set(matricula, [...(grupos.get(matricula) ?? []), linha]);
  }
  return grupos;
}

function planejarAluno(
  plano: PlanoDePreenchimento,
  aluno: AlunoNaTela,
  linha: string[],
  entrada: EntradaDoPlano,
): void {
  for (const { alvo, coluna, campo } of destinosDoAluno(aluno, entrada)) {
    const original = linha[coluna] ?? "";
    const leitura = lerNota(original, lerNotaMaxima(campo));
    if (leitura.tipo === "invalida")
      plano.invalidas.push({ aluno, alvo, motivo: leitura.motivo });
    if (leitura.tipo !== "valida" || !campo) continue;
    const anterior = campo.value.trim();
    if (dispensaEscrita(plano, aluno, alvo, anterior, leitura.nota)) continue;
    plano.alteracoes.push({
      aluno,
      alvo,
      campo,
      anterior,
      nova: leitura.nota,
      original: original.trim(),
    });
  }
  plano.mediasEmBranco.push(...acharMediasEmBranco(plano, aluno, entrada));
}

// Uma média igual à da tela ainda é escrita se uma tarefa da unidade mudar: o
// recálculo do SIGAA, disparado pela tarefa, a sobrescreveria
function dispensaEscrita(
  plano: PlanoDePreenchimento,
  aluno: AlunoNaTela,
  alvo: AlvoDaNota,
  anterior: string,
  nova: string,
): boolean {
  if (normalizarValorDoCampo(anterior) !== nova) return false;
  if (alvo.tipo !== "media") return true;
  return !plano.alteracoes.some(
    (a) =>
      a.aluno === aluno &&
      a.alvo.tipo === "tarefa" &&
      a.alvo.unidade === alvo.unidade,
  );
}

// O SIGAA só calcula a média de uma unidade com todas as tarefas preenchidas;
// a média vinda da planilha dispensa o aviso
function acharMediasEmBranco(
  plano: PlanoDePreenchimento,
  aluno: AlunoNaTela,
  entrada: EntradaDoPlano,
): MediaEmBranco[] {
  const preenchidos = new Set(
    plano.alteracoes.filter((a) => a.aluno === aluno).map((a) => a.campo),
  );
  const tarefas = camposDeTarefa(aluno, entrada.colunas);
  const alcancadas = new Set(
    tarefas.filter((t) => preenchidos.has(t.campo)).map((t) => t.unidade),
  );
  const ficaVazia = (t: CampoDeTarefa): boolean =>
    !preenchidos.has(t.campo) && t.campo.value.trim() === "";
  const mediaPreenchida = (unidade: number): boolean =>
    preenchidos.has(campoDaMedia(aluno, entrada.colunas, unidade)!);
  return [...alcancadas]
    .filter((unidade) => !mediaPreenchida(unidade))
    .filter((unidade) =>
      tarefas.some((t) => t.unidade === unidade && ficaVazia(t)),
    )
    .map((unidade) => ({ aluno, unidade }));
}

function campoDaMedia(
  aluno: AlunoNaTela,
  colunas: ColunaDeNota[],
  unidade: number,
): HTMLInputElement | undefined {
  const indice = colunas.findIndex(
    (coluna) => coluna.tipo === "media" && coluna.unidade === unidade,
  );
  return aluno.camposNota[indice];
}

interface CampoDeTarefa {
  unidade: number;
  campo: HTMLInputElement;
}

function camposDeTarefa(
  aluno: AlunoNaTela,
  colunas: ColunaDeNota[],
): CampoDeTarefa[] {
  return colunas.flatMap((coluna, indice) => {
    const campo = aluno.camposNota[indice];
    return coluna.tipo === "tarefa" && campo
      ? [{ unidade: coluna.unidade, campo }]
      : [];
  });
}

// A avaliação final vem por último: o SIGAA a habilita a partir das unidades
function destinosDoAluno(
  aluno: AlunoNaTela,
  entrada: EntradaDoPlano,
): Destino[] {
  const { colunas, associacao } = entrada;
  const destinos: Destino[] = colunas.flatMap((alvo, indice) => {
    const coluna = associacao.colunas[indice];
    if (coluna === undefined) return [];
    return [{ alvo, coluna, campo: aluno.camposNota[indice] }];
  });
  if (associacao.avaliacaoFinal !== undefined)
    destinos.push({
      alvo: { tipo: "avaliacaoFinal" },
      coluna: associacao.avaliacaoFinal,
      campo: aluno.campoAvaliacaoFinal,
    });
  return destinos;
}

/**
 * Nome do alvo como aparece na tela; a tarefa leva a descrição, pois siglas se repetem.
 *
 * @example
 * rotularAlvo({ tipo: "unidade", numero: 2 }); // "Unid. 2"
 * rotularAlvo({ tipo: "media", unidade: 1 }); // "Unid. 1 · Média"
 * rotularAlvo({ tipo: "tarefa", unidade: 1, tarefa: { sigla: "t1", descricao: "Lista" } }); // "Unid. 1 · t1 (Lista)"
 */
export function rotularAlvo(alvo: AlvoDaNota): string {
  if (alvo.tipo === "avaliacaoFinal") return "Avaliação final";
  if (alvo.tipo === "unidade") return `Unid. ${alvo.numero}`;
  if (alvo.tipo === "media") return `Unid. ${alvo.unidade} · Média`;
  const { sigla, descricao } = alvo.tarefa;
  const detalhe = descricao && descricao !== sigla ? ` (${descricao})` : "";
  return `Unid. ${alvo.unidade} · ${sigla}${detalhe}`;
}
