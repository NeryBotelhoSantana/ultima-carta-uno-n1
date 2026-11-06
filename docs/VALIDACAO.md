# Validação do projeto

Validação local em 6 de novembro de 2026.

## Concluído

- `npm test`: 18 testes aprovados, incluindo 100 rodadas simuladas com preservação de todas as cartas.
- `npm run build`: saída pública gerada sem dependências externas de execução.
- Verificação estática de design: sem erros ou avisos.
- Inspeção em navegador nos tamanhos 1440, 768 e 390 px: zero falhas, zero transbordamento horizontal e zero erros de console. Dois avisos intencionais referentes às bordas e aos números das cartas, documentados em DESIGN.md.
- Fluxo real no navegador: criação de sala, entrada de outro participante por requisição independente, distribuição de sete cartas, jogada válida e recarga com recuperação da mesma mão.
- Treino no navegador: jogada humana seguida por jogadas dos dois adversários virtuais.
- Abertura e fechamento das regras com foco no diálogo.
- Ajuste visual do leque no celular e aumento dos textos menores que 12 px.
- Nenhuma regra de design foi suprimida.

## Pendente de acesso às contas pessoais

- Criar o projeto pessoal no Supabase e executar o esquema.
- Validar a leitura/escrita e a atualização condicional no banco remoto.
- Executar os verificadores de segurança do Supabase no novo projeto.
- Criar e publicar o projeto pessoal na Vercel.
- Confirmar a URL pública em duas sessões independentes e a persistência remota.

As conexões disponíveis no momento da preparação retornaram apenas a organização `mortalhaaaam` no Supabase e o espaço `mortalhaaaam's projects` na Vercel. Nenhum recurso foi criado nesses espaços. O SQL e a configuração foram preparados, mas ainda não constituem uma publicação validada.
