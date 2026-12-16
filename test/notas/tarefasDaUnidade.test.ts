// Unidades com tarefas: a Unid. 1 tem duas tarefas com a mesma sigla, como em
// amostras/lancar_notas_com_tarefas.html, e a Unid. 2 não tem tarefas.
import { describe, expect, it } from "vitest";
import { aplicarPlano } from "../../src/notas/aplicacaoNotas";
import { descreverPreenchimento } from "../../src/notas/avisoNotas";
import {
  interpretarPlanilhaColada,
  sugerirAssociacao,
  type AssociacaoDeColunas,
} from "../../src/notas/planilhaColada";
import {
  planejarPreenchimento,
  rotularAlvo,
} from "../../src/notas/planoPreenchimento";
import { montarPrevia } from "../../src/notas/previaNotas";
import { lerNotaMaxima } from "../../src/notas/telaLancarNotas";
import { CalculoDeMediaFalso } from "../fakes/CalculoDeMediaFalso";
import {
  criarAlunosSimulados,
  lerTelaSimulada,
  montarTelaLancarNotas,
  type TarefaSimulada,
} from "../suporte/telaLancarNotas";

const TAREFAS: TarefaSimulada[][] = [
  [
    { sigla: "t1", descricao: "Lista 1" },
    { sigla: "t1", descricao: "Lista 2", notaMaxima: 2.5 },
  ],
];

function abrirTela() {
  const tela = lerTelaSimulada(
    montarTelaLancarNotas(criarAlunosSimulados(2), TAREFAS),
  );
  new CalculoDeMediaFalso().instalar(tela.tabela);
  return tela;
}

function planejar(
  texto: string,
  associacao?: (padrao: AssociacaoDeColunas) => AssociacaoDeColunas,
) {
  const { alunos, colunas, tabela } = abrirTela();
  const planilha = interpretarPlanilhaColada(
    texto,
    new Set(alunos.map((a) => a.matricula)),
  )!;
  const sugerida = sugerirAssociacao(planilha, colunas);
  const plano = planejarPreenchimento({
    alunos,
    colunas,
    planilha,
    associacao: associacao ? associacao(sugerida) : sugerida,
  });
  return { plano, alunos, tabela };
}

const valor = (tabela: HTMLTableElement, nome: string): string =>
  tabela.querySelector<HTMLInputElement>(`input[name="${nome}"]`)!.value;

describe("leitura da tela com tarefas", () => {
  it("lê as tarefas de cada unidade, com sigla e descrição", () => {
    expect(abrirTela().unidades).toEqual([
      {
        numero: 1,
        tarefas: [
          { sigla: "t1", descricao: "Lista 1" },
          { sigla: "t1", descricao: "Lista 2" },
        ],
      },
      { numero: 2, tarefas: [] },
    ]);
  });

  it("põe as tarefas e a média no lugar da unidade que as tem", () => {
    expect(abrirTela().colunas.map(rotularAlvo)).toEqual([
      "Unid. 1 · t1 (Lista 1)",
      "Unid. 1 · t1 (Lista 2)",
      "Unid. 1 · Média",
      "Unid. 2",
    ]);
  });

  it("alinha os campos às colunas, com a média depois das tarefas", () => {
    const [aluno] = abrirTela().alunos;
    expect(aluno!.camposNota.map((c) => c.name)).toEqual([
      "aval_000",
      "aval_001",
      "nota_00",
      "nota_01",
    ]);
  });

  it("lê a nota máxima do campo, com 10 quando ele não diz", () => {
    const [aluno] = abrirTela().alunos;
    expect(aluno!.camposNota.map(lerNotaMaxima)).toEqual([10, 2.5, 10, 10]);
    expect(lerNotaMaxima(undefined)).toBe(10);
  });
});

describe("sugestão de colunas com tarefas", () => {
  it("associa tarefas pela descrição quando a sigla se repete", () => {
    const { plano } = planejar(
      "Matrícula\tt1\tLista 2\tLista 1\tU2\n500001\t1\t2\t3\t4",
    );
    expect(
      plano.alteracoes.map((a) => `${rotularAlvo(a.alvo)}: ${a.nova}`),
    ).toEqual([
      "Unid. 1 · t1 (Lista 1): 3,0",
      "Unid. 1 · t1 (Lista 2): 2,0",
      "Unid. 2: 4,0",
    ]);
  });

  it("associa pela sigla quando nenhuma outra tarefa a usa", () => {
    const { colunas } = lerTelaSimulada(
      montarTelaLancarNotas(criarAlunosSimulados(1), [
        [{ sigla: "T1", descricao: "Lista" }],
        [{ sigla: "T2", descricao: "Prova" }],
      ]),
    );
    const planilha = interpretarPlanilhaColada(
      "Matrícula\tt2\tt1\n500001\t1\t2",
      new Set(["500001"]),
    )!;
    expect(sugerirAssociacao(planilha, colunas).colunas).toEqual([
      2,
      undefined,
      1,
      undefined,
    ]);
  });

  it("não sugere uma coluna que casaria com dois destinos", () => {
    const { colunas } = lerTelaSimulada(
      montarTelaLancarNotas(criarAlunosSimulados(1), [
        [{ sigla: "U2", descricao: "Lista" }],
      ]),
    );
    const planilha = interpretarPlanilhaColada(
      "Matrícula\tU2\n500001\t1",
      new Set(["500001"]),
    )!;
    expect(sugerirAssociacao(planilha, colunas).colunas).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe("média de uma unidade com tarefas", () => {
  it("sugere para a média a coluna da unidade, mas não a chamada Média", () => {
    const { plano } = planejar("Matrícula\tMédia\tU1\n500001\t5\t6");
    expect(
      plano.alteracoes.map((a) => `${rotularAlvo(a.alvo)}: ${a.nova}`),
    ).toEqual(["Unid. 1 · Média: 6,0"]);
  });

  it("escreve a média da planilha depois das tarefas, prevalecendo sobre o cálculo", () => {
    const { plano, tabela } = planejar(
      "Matrícula\tLista 1\tLista 2\tU1\n500001\t9\t1\t7,5",
    );
    aplicarPlano(plano);
    expect(valor(tabela, "nota_00")).toBe("7,5");
  });

  it("reescreve a média igual à da tela quando uma tarefa muda", () => {
    const { plano, tabela } = planejarComMediaNaTela(
      "Matrícula\tLista 1\tU1\n500001\t9\t7,5",
    );
    aplicarPlano(plano);
    expect(valor(tabela, "nota_00")).toBe("7,5");
    expect(plano.mediasEmBranco).toEqual([]);
  });

  it("não reescreve a média igual à da tela se nenhuma tarefa muda", () => {
    const { plano } = planejarComMediaNaTela("Matrícula\tU1\n500001\t7,5");
    expect(plano.alteracoes).toEqual([]);
  });

  it("com a média na planilha, não avisa média em branco", () => {
    const { plano } = planejar("Matrícula\tLista 1\tU1\n500001\t9\t8");
    expect(plano.mediasEmBranco).toEqual([]);
  });
});

describe("preenchimento de tarefas", () => {
  it("recusa a nota acima da nota máxima da tarefa", () => {
    const { plano } = planejar(
      "Matrícula\tLista 1\tLista 2\n500001\t9\t3\n500002\t8\t2,5",
    );
    expect(plano.invalidas.map((i) => i.motivo)).toEqual(['"3" passa de 2,5']);
  });

  it("preenche as tarefas e deixa o SIGAA recalcular a média da unidade", () => {
    const { plano, tabela } = planejar(
      "Matrícula\tLista 1\tLista 2\n500001\t9\t1",
    );
    aplicarPlano(plano);
    expect(valor(tabela, "aval_000")).toBe("9,0");
    expect(valor(tabela, "aval_001")).toBe("1,0");
    expect(valor(tabela, "nota_00")).toBe("5,0");
  });

  it("avisa as médias que ficarão em branco por tarefa sem nota", () => {
    const { plano } = planejar("Matrícula\tLista 1\n500001\t9");
    expect(
      plano.mediasEmBranco.map(
        (m) => `${m.aluno.matricula} Unid. ${m.unidade}`,
      ),
    ).toEqual(["500001 Unid. 1"]);
    const previa = montarPrevia(document, plano)
      .map((e) => e.textContent)
      .join("\n");
    expect(previa).toContain(
      "Médias de unidade que ficarão em branco até todas as tarefas terem nota (1)",
    );
  });

  it("não avisa quando a outra tarefa já tem nota no SIGAA", () => {
    expect(planejarComTarefaJaLancada().mediasEmBranco).toEqual([]);
  });

  it("desfazer devolve as tarefas e a média anteriores", () => {
    const { plano, tabela } = planejar(
      "Matrícula\tLista 1\tLista 2\n500001\t9\t1",
    );
    const resultado = aplicarPlano(plano);
    resultado.desfazer();
    expect(
      ["aval_000", "aval_001", "nota_00"].map((n) => valor(tabela, n)),
    ).toEqual(["", "", ""]);
  });

  it("conta as médias em branco no resumo", () => {
    const { plano } = planejar("Matrícula\tLista 1\n500001\t9");
    expect(descreverPreenchimento(plano, aplicarPlano(plano))).toContain(
      "1 média de unidade em branco (tarefa sem nota)",
    );
  });
});

function planejarComTarefaJaLancada() {
  const [aluno] = criarAlunosSimulados(1);
  aluno!.tarefas = [["", "2,0"]];
  const { alunos, colunas } = lerTelaSimulada(
    montarTelaLancarNotas([aluno!], TAREFAS),
  );
  const planilha = interpretarPlanilhaColada(
    "Matrícula\tLista 1\n500001\t9",
    new Set(["500001"]),
  )!;
  return planejarPreenchimento({
    alunos,
    colunas,
    planilha,
    associacao: sugerirAssociacao(planilha, colunas),
  });
}

// Um aluno cuja Unid. 1 já tem média 7,5 na tela
function planejarComMediaNaTela(texto: string) {
  const [aluno] = criarAlunosSimulados(1);
  aluno!.notas = ["7,5", ""];
  const { alunos, colunas, tabela } = lerTelaSimulada(
    montarTelaLancarNotas([aluno!], TAREFAS),
  );
  new CalculoDeMediaFalso().instalar(tabela);
  const planilha = interpretarPlanilhaColada(texto, new Set(["500001"]))!;
  const plano = planejarPreenchimento({
    alunos,
    colunas,
    planilha,
    associacao: sugerirAssociacao(planilha, colunas),
  });
  return { plano, tabela };
}
