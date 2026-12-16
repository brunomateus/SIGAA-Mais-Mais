// Imitação anonimizada da tela Lançar Notas (ensino/consolidacao/detalhesTurma.jsf),
// com a estrutura da página real usada pelos seletores: tabela "Alunos matriculados",
// marcadores das unidades no cabeçalho, um campo nota_ por unidade e o campo da
// avaliação final (classe "recuperacao"), desabilitado até a média pedir.
// Uma unidade com tarefas ganha, como em amostras/lancar_notas_com_tarefas.html,
// uma segunda linha de cabeçalho (marcadores aval-tmp, descrição no title) e, em
// cada aluno, um campo aval_ por tarefa antes do nota_ da média.

import {
  lerUnidades,
  listarAlunosNaTela,
  listarColunasDeNota,
} from "../../src/notas/telaLancarNotas";

/** Uma tarefa de uma unidade simulada. */
export interface TarefaSimulada {
  sigla: string;
  descricao: string;
  notaMaxima?: number;
}

export interface AlunoSimulado {
  matricula: string;
  nome: string;
  /** Uma nota por unidade, no formato do SIGAA ("7,5"); "" para vazio. */
  notas: string[];
  avaliacaoFinal?: string;
  /** Notas das tarefas, por unidade e na ordem das tarefas; ausente vale "". */
  tarefas?: string[][];
}

/** Alunos fictícios, com matrículas a partir de 500001 e notas vazias. */
export function criarAlunosSimulados(
  quantidade: number,
  unidades = 2,
): AlunoSimulado[] {
  return Array.from({ length: quantidade }, (_, i) => ({
    matricula: String(500001 + i),
    nome: `ALUNO FICTÍCIO ${i + 1}`,
    notas: Array.from({ length: unidades }, () => ""),
  }));
}

function cabecalho(unidades: number, tarefas: TarefaSimulada[][]): string {
  const colunas = Array.from({ length: unidades }, (_, i) => {
    const quantas = tarefas[i]?.length ?? 0;
    return `<th colspan="${quantas > 0 ? quantas + 1 : 1}">Unid. ${i + 1} <input type="hidden" class="unidade-tmp" value="${i + 1}"></th>`;
  }).join("");
  const principal = `<tr><th>Matrícula</th><th>Nome <input type="hidden" name="unidade" id="unidade"></th>${colunas}<th>Nota Final</th><th>Resultado</th><th>Faltas</th><th>Sit.</th></tr>`;
  return `<thead>${principal}${linhaDasTarefas(unidades, tarefas)}</thead>`;
}

function linhaDasTarefas(
  unidades: number,
  tarefas: TarefaSimulada[][],
): string {
  if (tarefas.every((daUnidade) => daUnidade.length === 0)) return "";
  const colunas = Array.from({ length: unidades }, (_, i) => {
    const daUnidade = tarefas[i] ?? [];
    if (daUnidade.length === 0) return "<th></th>";
    const celulas = daUnidade.map(
      (t, k) =>
        `<th title="${t.descricao} ">${t.sigla} <input type="hidden" class="aval-tmp" value="9${i}${k}"></th>`,
    );
    return `${celulas.join("")}<th>Média</th>`;
  }).join("");
  return `<tr><th></th><th><input type="hidden" name="avaliacao" id="avaliacao"></th>${colunas}<th></th><th></th><th></th><th></th></tr>`;
}

function camposDaUnidade(
  aluno: AlunoSimulado,
  indice: number,
  u: number,
  tarefas: TarefaSimulada[],
): string {
  const daTarefa = tarefas.map(
    (t, k) =>
      `<td><input type="text" name="aval_${indice}${u}${k}" class="avaliacao${indice}${u}" peso="1" onblur="verificaNotaMaior(this, ${(t.notaMaxima ?? 10).toFixed(1)})" value="${aluno.tarefas?.[u]?.[k] ?? ""}" size="3"></td>`,
  );
  const daUnidade = `<td><input type="text" maxlength="4" name="nota_${indice}${u}" class="1" onblur="verificaNotaMaiorDez(this);" value="${aluno.notas[u] ?? ""}" size="3"></td>`;
  return [...daTarefa, daUnidade].join("");
}

function linha(
  aluno: AlunoSimulado,
  indice: number,
  tarefas: TarefaSimulada[][],
): string {
  const notas = aluno.notas
    .map((_, u) => camposDaUnidade(aluno, indice, u, tarefas[u] ?? []))
    .join("");
  const desabilitada = aluno.avaliacaoFinal ? "" : " disabled";
  return `<tr id="linha_${indice}">
    <td>${aluno.matricula} <label title=""> </label></td>
    <td> ${aluno.nome} <div><span><img alt="Deficiência física"><span>(Deficiência física)</span></span></div></td>
    ${notas}
    <td><input type="text" maxlength="4" name="recup_${indice}" value="${aluno.avaliacaoFinal ?? ""}" class="recuperacao"${desabilitada}></td>
    <td><label class="resultado">--</label></td>
    <td><input type="text" name="faltas_${indice}" class="faltas" value=""></td>
    <td><label class="situacao">--</label></td>
  </tr>`;
}

/**
 * A tela Lançar Notas com os alunos dados; todos com o mesmo número de unidades.
 * `tarefas[u]` são as tarefas da unidade de índice `u` (nenhuma, por padrão).
 */
export function montarTelaLancarNotas(
  alunos: AlunoSimulado[],
  tarefas: TarefaSimulada[][] = [],
): Document {
  const unidades = alunos[0]?.notas.length ?? 2;
  const documento = document.implementation.createHTMLDocument("notas");
  documento.body.innerHTML = `<form id="form" name="form" method="post" action="/sigaa/ensino/consolidacao/detalhesTurma.jsf">
    <div class="notas"><table class="listagem" id="notas-turma">
      <caption>Alunos matriculados</caption>
      ${cabecalho(unidades, tarefas)}
      <tbody>${alunos.map((aluno, i) => linha(aluno, i, tarefas)).join("")}</tbody>
    </table></div>
  </form>`;
  return documento;
}

/** A tabela de notas da tela simulada. */
export function tabelaDeNotas(documento: Document): HTMLTableElement {
  const tabela = documento.querySelector<HTMLTableElement>("#notas-turma");
  if (!tabela) throw new Error("#notas-turma ausente da tela simulada");
  return tabela;
}

/** Lê a tela simulada como a extensão lê: tabela, colunas de nota e alunos. */
export function lerTelaSimulada(documento: Document) {
  const tabela = tabelaDeNotas(documento);
  const unidades = lerUnidades(tabela);
  return {
    tabela,
    unidades,
    colunas: listarColunasDeNota(unidades),
    alunos: listarAlunosNaTela(tabela, unidades),
  };
}
