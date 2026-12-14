# Cidade Internet — portal acadêmico

Site demonstrativo inspirado nas informações públicas da Cidade Internet, de Confresa-MT. O portal tem duas áreas principais: a página do cliente para enviar e consultar solicitações e a área administrativa para acompanhar os pedidos.

## Executar no computador

1. Instale o Node.js 18 ou superior.
2. Abra esta pasta no Visual Studio Code.
3. Abra **Terminal > Novo Terminal**.
4. Execute `npm install`.
5. Execute `npm start`.
6. Abra `http://localhost:3000` no navegador.

Acesso administrativo local: usuário `admin` e senha `Cidade@2026`. A senha padrão existe apenas para facilitar o teste local. No Render, configure uma senha própria nas variáveis do serviço.

## Estrutura

- `server.js`: servidor, recebimento dos pedidos e login administrativo.
- `public/index.html`: página inicial.
- `public/cliente.html`: envio e consulta de solicitações.
- `public/admin.html`: painel administrativo.
- `public/css/style.css`: aparência do site.
- `public/js/cliente.js`: funções da área do cliente.
- `public/js/admin.js`: funções da área administrativa.
- `data/solicitacoes.json`: dados de demonstração.
- `render.yaml`: configuração inicial para o Render.

## Publicação

O projeto usa um servidor Node.js, por isso deve ser publicado como **Web Service** no Render, conectado ao repositório do GitHub. Os comandos são `npm install` para instalar as dependências e `npm start` para iniciar o site.

No Render, configure `ADMIN_USER` com `admin`, `ADMIN_PASSWORD` com uma senha criada por você e `SESSION_SECRET` com uma chave longa e exclusiva. Não coloque a senha real no GitHub.

## Observação sobre os pedidos

Para manter o projeto simples, as solicitações ficam em `data/solicitacoes.json`. O armazenamento local do plano gratuito do Render é temporário: os pedidos podem desaparecer quando o serviço reiniciar ou for publicado novamente. Para um sistema real, seria necessário conectar um banco de dados persistente. Não use este protótipo para dados pessoais reais.

O site é um projeto acadêmico independente e não é o sistema interno da Cidade Internet.
