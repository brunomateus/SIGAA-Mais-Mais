# Sigga++

Extensão que encurta caminhos e ajusta telas do SIGAA da UFC, com foco no trabalho do docente.

## Acesso

**Vínculo**:
Uma relação do usuário com a universidade (ex.: servidor, discente) escolhida ao entrar no SIGAA; vínculos encerrados (inativos) continuam sendo vínculos.
_Avoid_: Perfil, papel

**Vínculo favorito**:
O vínculo em que o usuário entra automaticamente ao fazer login.
_Avoid_: Vínculo padrão, vínculo preferido

**Comunicado**:
Mensagem da administração do SIGAA exibida numa tela intermediária logo após a escolha do vínculo, que o usuário dispensa com "Continuar".
_Avoid_: Aviso, notificação

## Turmas e frequência

**Componente curricular**:
Uma disciplina do currículo, identificada por um código (ex.: QXD0253); pode ser oferecido em várias turmas no mesmo período.
_Avoid_: Disciplina, unidade curricular, matéria

**Turma**:
A turma virtual de um componente curricular, onde o docente acompanha alunos e aulas.
_Avoid_: Disciplina, classe

**Subturma**:
Uma divisão de uma turma; o SIGAA exige escolher uma antes da chamada, mesmo quando só existe uma.
_Avoid_: Grupo, seção

**Data de aula**:
Um dia do calendário da turma em que há aula e, portanto, chamada; uma turma tem no máximo uma aula por dia.
_Avoid_: Dia letivo, encontro

**Tópico de aula**:
Um assunto da turma planejado pelo docente para um período (início e fim) e exibido na página da turma.
_Avoid_: Conteúdo programado (é o nome da tela que lista os tópicos), aula

**Material**:
Um arquivo, tarefa, fórum ou outro recurso vinculado a um tópico de aula; deixa de existir quando o tópico é removido.
_Avoid_: Anexo, recurso

**Notícia**:
Um aviso que o docente publica na turma virtual para os alunos da turma.
_Avoid_: Aviso, comunicado, mensagem

**Unidade**:
Uma das etapas em que o período letivo da turma é dividido; cada aluno recebe uma nota por unidade, e o número de unidades varia de turma para turma.
_Avoid_: Bimestre, etapa, AP

**Tarefa**:
Uma atividade que o docente cadastra associada a uma unidade; quando a unidade tem tarefas, cada aluno recebe uma nota por tarefa, e a nota da unidade é calculada a partir delas.
_Avoid_: Avaliação da unidade, subnota, atividade

**Nota**:
Um valor de 0 a 10, com uma casa decimal, atribuído a um aluno numa unidade, numa tarefa ou na avaliação final.
_Avoid_: Conceito, pontuação

**Avaliação final**:
A avaliação extra feita apenas pelo aluno cuja média nas unidades não basta para a aprovação direta.
_Avoid_: Recuperação, AF, nota final

**Planilha de notas**:
A planilha do próprio docente, fora do SIGAA, de onde as notas são copiadas.
_Avoid_: Pauta, diário

**Chamada**:
O registro de presença dos alunos de uma turma em uma data de aula.
_Avoid_: Lançar frequência, frequência (para o ato), presença

## Avaliação institucional

**Avaliação institucional**:
O período em que o docente avalia as condições do exercício da docência e cada uma das suas turmas.
_Avoid_: Avaliação docente, CPA

**Autoavaliação do docente**:
O questionário em que o docente avalia a própria atuação numa turma; há uma por turma, mesmo entre turmas do mesmo componente curricular.
_Avoid_: Avaliação do docente, autoavaliação da turma

**Avaliação do alunado**:
O questionário em que o docente avalia os alunos de uma turma.
_Avoid_: Avaliação dos alunos, avaliação discente
