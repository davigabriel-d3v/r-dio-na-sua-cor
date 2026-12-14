# Rádio Assembleia de Deus Marabá

Plataforma oficial da Rádio Assembleia de Deus Marabá para transmissão de áudio ao vivo, programação, conteúdo, interação com ouvintes e administração da operação da rádio.

O projeto reúne o site público, o painel administrativo, os serviços de apoio no Supabase e um invólucro Android para distribuição como aplicativo.

> **Site:** https://www.radio-ass-de-deus-tuc.com.br

---

## Índice

- [Visão geral](#visão-geral)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Rotas disponíveis](#rotas-disponíveis)
- [Requisitos](#requisitos)
- [Executar localmente](#executar-localmente)
- [Comandos](#comandos)
- [Backend e serviços externos](#backend-e-serviços-externos)
- [Banco de dados e migrações](#banco-de-dados-e-migrações)
- [Transmissão ao vivo com LiveKit](#transmissão-ao-vivo-com-livekit)
- [Notificações push](#notificações-push)
- [Aplicativo Android](#aplicativo-android)
- [Testes e qualidade](#testes-e-qualidade)
- [Publicação](#publicação)
- [Segurança](#segurança)
- [Contribuição](#contribuição)
- [Licença](#licença)

## Visão geral

A plataforma foi desenvolvida para facilitar o acesso à programação da rádio em diferentes dispositivos. O ouvinte pode acompanhar a transmissão, conhecer as novidades, consultar conteúdos publicados e interagir com a equipe por meio dos recursos disponíveis no site.

A aplicação também oferece uma área administrativa para que a equipe autorizada gerencie a programação e os conteúdos sem precisar alterar o código-fonte a cada atualização.

## Funcionalidades

### Experiência do ouvinte

- Reprodução da transmissão de rádio pela internet.
- Controles de reprodução e volume.
- Alternância entre os modos de reprodução disponíveis.
- Exibição e organização de músicas, programas e vinhetas conforme a configuração da rádio.
- Envio de pedidos de música.
- Exibição de novidades e publicações.
- Área de vídeos integrada ao conteúdo do YouTube.
- Informações sobre a rádio e seus canais.
- Compartilhamento do site e acesso à página de instalação do aplicativo.
- Página de apoio financeiro com instruções para contribuição via Pix.
- Notificações push para avisos e novidades, mediante autorização do usuário.
- Layout adaptado para celulares, tablets e computadores.

### Painel administrativo

O painel em `/admin` concentra ferramentas para a equipe autorizada, incluindo:

- Controle da reprodução e da transmissão.
- Biblioteca de áudios e organização de faixas.
- Gerenciamento de vinhetas e intervalos.
- Consulta e acompanhamento de pedidos de música.
- Visualização de visitantes conectados.
- Controle de transmissão ao vivo pelo LiveKit.
- Cadastro e gerenciamento de patrocinadores.
- Publicação de novidades.
- Gerenciamento de acessos e permissões da equipe.
- Administração de vídeos e da programação, conforme os módulos habilitados.

O acesso administrativo depende de autenticação e das permissões configuradas no backend. Não compartilhe contas administrativas.

## Tecnologias

| Área | Tecnologia |
| --- | --- |
| Interface | React 19 e TypeScript |
| Aplicação e rotas | TanStack Start e TanStack Router |
| Ferramentas de desenvolvimento | Vite |
| Estilização | Tailwind CSS 4 |
| Componentes | Radix UI e componentes próprios |
| Ícones | Lucide React |
| Formulários e validação | React Hook Form e Zod |
| Dados e backend | Supabase |
| Transmissão interativa | LiveKit |
| Aplicativo Android | Android Gradle Plugin / projeto nativo |
| Testes | Vitest e Testing Library |
| Padronização | ESLint e Prettier |
| Gerenciador de pacotes | Bun |

## Estrutura do projeto

```text
.
├── android-wrapper/          # Projeto Android
├── public/                   # Ícones, imagens, manifest e service worker
├── src/
│   ├── assets/               # Recursos visuais importados pela aplicação
│   ├── components/           # Componentes da interface
│   │   └── ui/               # Componentes reutilizáveis
│   ├── hooks/                # Hooks React
│   ├── lib/                  # Integrações, regras e utilitários
│   ├── routes/               # Rotas da aplicação
│   ├── styles.css            # Estilos globais
│   ├── router.tsx            # Configuração do roteador
│   └── server.ts             # Entrada do servidor
├── supabase/
│   ├── functions/            # Supabase Edge Functions
│   └── migrations/           # Migrações do banco de dados
├── .github/workflows/        # Automação de validação
├── package.json
├── bun.lock
├── vite.config.ts
└── vitest.config.ts
```

### Organização das rotas

As páginas ficam em `src/routes/`. O TanStack Router utiliza roteamento baseado em arquivos. O arquivo `src/routeTree.gen.ts` é gerado automaticamente; evite editá-lo manualmente.

## Rotas disponíveis

| Caminho | Finalidade |
| --- | --- |
| `/` | Página inicial e player da rádio |
| `/admin` | Painel administrativo |
| `/sobre` | Informações, termos e privacidade |
| `/videos` | Vídeos publicados |
| `/doacoes` | Apoio e contribuições |
| `/bio` | Página de links da rádio |
| `/compartilhar` | Compartilhamento da rádio |
| `/dowloads` | Página de download do aplicativo |
| `/atalho` | Página de acesso rápido |
| `/renovar` | Fluxo de renovação |
| `/renovacao-confirmada` | Confirmação de renovação |

## Requisitos

Para desenvolver e executar o projeto localmente, tenha:

- [Bun](https://bun.sh/) instalado.
- [Git](https://git-scm.com/) instalado.
- Acesso ao projeto Supabase utilizado pela aplicação, caso precise testar funcionalidades que dependem do backend.
- Navegador atualizado.

O projeto utiliza versões recentes do React, Vite e TanStack. Mantenha uma versão atual do ambiente JavaScript compatível com as dependências do projeto.

## Executar localmente

### 1. Clonar o repositório

```bash
git clone https://github.com/davigabriel-d3v/r-dio-na-sua-cor.git
cd r-dio-na-sua-cor
```

### 2. Instalar as dependências

```bash
bun install --frozen-lockfile
```

### 3. Iniciar o ambiente de desenvolvimento

```bash
bun run dev
```

O Vite exibirá no terminal o endereço local para abrir a aplicação no navegador.

### 4. Gerar e visualizar a versão de produção

```bash
bun run build
bun run preview
```

> Algumas funcionalidades dependem de serviços externos e de dados configurados no Supabase. A execução local do frontend, por si só, não substitui a configuração desses serviços.

## Comandos

| Comando | Descrição |
| --- | --- |
| `bun install --frozen-lockfile` | Instala as dependências respeitando o lockfile |
| `bun run dev` | Inicia o servidor de desenvolvimento |
| `bun run build` | Gera a versão de produção |
| `bun run build:dev` | Gera uma build usando o modo development |
| `bun run preview` | Serve localmente a build gerada |
| `bun run test` | Executa os testes uma vez |
| `bun run test:watch` | Executa os testes em modo de observação |
| `bun run lint` | Verifica o código com ESLint |
| `bun run format` | Formata os arquivos com Prettier |

## Backend e serviços externos

O backend utiliza Supabase para autenticação, banco de dados, armazenamento e funções serverless.

A integração do projeto está centralizada principalmente em:

- `src/lib/radio-supabase.ts`: comunicação com os serviços de dados e autenticação.
- `supabase/functions/`: funções executadas no ambiente Supabase.
- `supabase/migrations/`: estrutura e evolução do banco de dados.

A aplicação utiliza uma chave pública/publicável do Supabase no cliente. Esse tipo de chave não substitui as regras de segurança do banco: as tabelas devem possuir políticas RLS adequadas e as operações administrativas devem validar a sessão e as permissões no servidor.

Para operar uma instalação própria, confira as URLs e credenciais do projeto Supabase nos pontos de integração do código e configure os serviços correspondentes no painel do Supabase. Não publique chaves secretas.

## Banco de dados e migrações

As migrações versionadas estão em `supabase/migrations/`. Elas documentam a criação e as alterações das estruturas utilizadas pela rádio, incluindo configurações, pedidos, vídeos, status do site e notificações.

Ao preparar um ambiente novo:

1. Configure um projeto Supabase.
2. Revise as migrações disponíveis e aplique-as na ordem cronológica.
3. Configure as políticas de segurança (RLS) e permissões necessárias.
4. Publique as Edge Functions utilizadas pela aplicação.
5. Configure os secrets exigidos por cada função.
6. Crie e autorize as contas administrativas pelos procedimentos seguros do backend.

Não execute migrações diretamente em produção sem revisar o impacto e manter um backup.

## Transmissão ao vivo com LiveKit

A funcionalidade de transmissão ao vivo utiliza o LiveKit. Para habilitá-la:

1. Crie um projeto no [LiveKit Cloud](https://cloud.livekit.io/).
2. Obtenha a URL WebSocket, a API Key e a API Secret do projeto.
3. Cadastre no Supabase os secrets `LIVEKIT_URL`, `LIVEKIT_API_KEY` e `LIVEKIT_API_SECRET`.
4. Publique a Edge Function `livekit-token`.
5. Acesse o painel administrativo e teste a transmissão com microfone permitido pelo navegador.

A API Secret deve permanecer exclusivamente no ambiente seguro da função. Nunca a inclua no frontend, em arquivos versionados ou em variáveis públicas.

O guia específico está em [supabase/functions/livekit-token/README.md](supabase/functions/livekit-token/README.md).

## Notificações push

O projeto inclui um Service Worker em `public/sw.js` e a integração de notificações no componente `src/components/RadioPushNotifications.tsx`.

O navegador solicita autorização antes de registrar a inscrição de notificações. O envio e o gerenciamento são tratados pela Edge Function `radio-push`.

Para ativar esse recurso em outro ambiente:

- Publique a função `radio-push`.
- Configure os secrets de servidor exigidos pela função, incluindo as credenciais administrativas do Supabase.
- Configure e valide a persistência das chaves VAPID usadas pelo serviço.
- Utilize HTTPS e teste a inscrição em navegadores compatíveis.

Nunca exponha a chave de serviço do Supabase no navegador.

## Aplicativo Android

O diretório `android-wrapper/` contém o projeto Android associado à rádio. Ele possui configuração Gradle, manifesto, recursos visuais e código nativo para a atividade principal e o serviço de áudio em segundo plano.

Para abrir e compilar o aplicativo, utilize o Android Studio com o Android SDK e o Gradle compatíveis com as configurações do projeto. Revise o identificador do aplicativo, a versão e a assinatura antes de gerar uma versão para distribuição.

## Testes e qualidade

Os testes automatizados ficam próximos dos módulos ou em `src/test/`. A suíte utiliza Vitest e Testing Library.

Antes de enviar alterações, execute:

```bash
bun run lint
bun run test
bun run build
```

O GitHub Actions também executa automaticamente a instalação das dependências, o build de produção e os testes em eventos de push para a branch principal e em pull requests direcionados a ela.

## Publicação

A publicação depende do ambiente de hospedagem conectado ao repositório e dos serviços externos configurados.

Fluxo recomendado:

1. Desenvolver em uma branch separada.
2. Executar lint, testes e build localmente.
3. Abrir um pull request para `main`.
4. Aguardar a validação automática do GitHub Actions.
5. Revisar as alterações e integrar somente após a aprovação.
6. Confirmar a publicação e testar o site, o player e as funções administrativas no ambiente final.

Após alterações em banco de dados ou Edge Functions, publique também os recursos correspondentes no Supabase.

## Segurança

- Nunca envie senhas, tokens de sessão, chaves privadas ou secrets para o Git.
- Mantenha `SUPABASE_SERVICE_ROLE_KEY`, `LIVEKIT_API_SECRET` e demais credenciais privadas somente no ambiente seguro do servidor.
- Não confie apenas na interface para proteger operações administrativas: valide permissões no backend.
- Mantenha RLS habilitado e revise as políticas das tabelas.
- Não armazene dados pessoais desnecessários.
- Revise logs e mensagens de erro para evitar exposição de informações sensíveis.
- Utilize HTTPS em produção, especialmente para áudio, autenticação e notificações.

## Contribuição

Sugestões, correções e melhorias são bem-vindas.

1. Crie uma branch para sua alteração.
2. Faça mudanças pequenas e objetivas.
3. Execute lint, testes e build.
4. Descreva no pull request o que mudou e como validar.
5. Não inclua credenciais, dados reais de ouvintes ou arquivos privados nos commits.

## Licença

Este repositório não declara uma licença de código aberto. Todos os direitos sobre a marca, identidade visual, conteúdos e materiais da Rádio Assembleia de Deus Marabá pertencem aos respectivos titulares. Antes de reutilizar ou redistribuir qualquer parte do projeto, obtenha as autorizações necessárias.

---

**Rádio Assembleia de Deus Marabá**  
Louvor, Palavra e comunicação com os ouvintes.
