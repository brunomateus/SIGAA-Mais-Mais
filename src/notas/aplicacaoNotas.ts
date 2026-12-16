import { destacarPreenchido, removerDestaque } from "../comum/destaque";
import type {
  AlteracaoDeNota,
  PlanoDePreenchimento,
} from "./planoPreenchimento";

/** O que o preenchimento fez, e como voltar atrás antes de salvar. */
export interface ResultadoPreenchimento {
  preenchidas: AlteracaoDeNota[];
  /** Notas de avaliação final de alunos que o SIGAA não pôs em avaliação final. */
  foraDaAvaliacaoFinal: AlteracaoDeNota[];
  desfazer(): void;
}

/**
 * Escreve as notas do plano nos campos do SIGAA, sem salvar. Cada escrita dispara
 * o `keyup` que o SIGAA usa para recalcular média e situação (o `blur` não, pois
 * mostraria um alert); numa tarefa, ele recalcula também a média da unidade, por
 * isso a média vinda da planilha é escrita depois das tarefas, na ordem do plano.
 * A avaliação final vem por último, pois o recálculo a habilita ou apaga.
 *
 * @example
 * const resultado = aplicarPlano(plano);
 * resultado.desfazer(); // devolve os valores anteriores
 */
export function aplicarPlano(
  plano: PlanoDePreenchimento,
): ResultadoPreenchimento {
  const anteriores = registrarValores(plano.alteracoes);
  const unidades = plano.alteracoes.filter(
    (a) => a.alvo.tipo !== "avaliacaoFinal",
  );
  const finais = plano.alteracoes.filter(
    (a) => a.alvo.tipo === "avaliacaoFinal",
  );
  unidades.forEach(escrever);
  const habilitadas = finais.filter((alteracao) => !alteracao.campo.disabled);
  habilitadas.forEach(escrever);
  return {
    preenchidas: [...unidades, ...habilitadas],
    foraDaAvaliacaoFinal: finais.filter((a) => !habilitadas.includes(a)),
    desfazer: () => restaurar(anteriores),
  };
}

// Guarda todos os campos dos alunos afetados: o recálculo muda a média das unidades
// com tarefas e pode apagar a avaliação final. A ordem importa ao restaurar: as
// tarefas antes da média, que o keyup delas sobrescreve
function registrarValores(
  alteracoes: AlteracaoDeNota[],
): Map<HTMLInputElement, string> {
  const valores = new Map<HTMLInputElement, string>();
  for (const { aluno } of alteracoes) {
    const campos = [...aluno.camposNota, aluno.campoAvaliacaoFinal];
    for (const campo of campos)
      if (campo && !valores.has(campo)) valores.set(campo, campo.value);
  }
  return valores;
}

// O destaque vem depois do recálculo, que repinta o fundo da avaliação final
function escrever({ campo, nova }: AlteracaoDeNota): void {
  campo.value = nova;
  recalcular(campo);
  destacarPreenchido(campo);
}

function restaurar(valores: Map<HTMLInputElement, string>): void {
  for (const [campo, valor] of valores) {
    removerDestaque(campo);
    campo.value = valor;
    recalcular(campo);
  }
}

function recalcular(campo: HTMLInputElement): void {
  campo.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
}
