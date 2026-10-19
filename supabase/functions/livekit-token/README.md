# Configuração da transmissão ao vivo

A interface e a função segura de emissão de tokens já estão no projeto, mas a transmissão não começa até configurar uma conta LiveKit Cloud.

## 1. Criar o projeto LiveKit

1. Crie um projeto no [LiveKit Cloud](https://cloud.livekit.io/).
2. Na seção de credenciais do projeto, copie a URL do servidor (normalmente começa com `wss://`), a API Key e a API Secret.

## 2. Configurar secrets no Supabase

Abra [Edge Function Secrets do projeto](https://supabase.com/dashboard/project/cirtlwptslnyzymzdurs/functions/secrets) e adicione estas variáveis:

- `LIVEKIT_URL`: URL WebSocket do LiveKit, por exemplo `wss://seu-projeto.livekit.cloud`
- `LIVEKIT_API_KEY`: API Key do LiveKit
- `LIVEKIT_API_SECRET`: API Secret do LiveKit

Nunca coloque a API Secret no código do navegador, no GitHub ou em variáveis públicas do Vercel.

A função também usa as variáveis padrão do Supabase `SUPABASE_URL` e `SUPABASE_ANON_KEY`.

## 3. Testar

1. Aguarde o deploy do site pela Vercel.
2. Entre em `/admin` com a conta administradora autorizada.
3. Abra **Ao vivo** e clique em **Entrar ao vivo**.
4. Permita o uso do microfone.
5. Abra o site em outro dispositivo ou navegador, inicie a audição e confirme que a voz chega em tempo real.
6. Clique em **Encerrar transmissão** e confirme que a programação automática retorna.

A transmissão exige HTTPS e acesso ao microfone. A primeira conexão também depende da configuração correta dos secrets do LiveKit.
