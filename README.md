# EuEmpreendedor

O EuEmpreendedor foi criado para facilitar a rotina de quem trabalha por conta própria, como eletricistas, encanadores, pintores, técnicos e autônomos em geral. A ideia é substituir os orçamentos feitos no papel ou improvisados em mensagens soltas por um fluxo simples e profissional direto no celular.

Pelo aplicativo, o profissional cadastra seus clientes, monta e edita orçamentos em poucos segundos, registra observações do atendimento, gera um PDF pronto para impressão ou envia um link seguro em HTTPS pelo WhatsApp para o próprio cliente aprovar ou recusar a proposta pelo navegador.

O sistema já está publicado em produção com servidor em nuvem no Railway (com HTTPS e banco PostgreSQL) e aplicativo Android empacotado em APK pelo EAS Build.


## O que o projeto já faz

- Login protegido por usuário e senha conectado ao servidor.
- Painel geral com a quantidade de orçamentos do mês, estimativa de faturamento e últimos registros.
- Cadastro completo de clientes, com busca rápida, edição, exclusão e cadastro rápido direto na tela de orçamento.
- Criação de orçamentos com múltiplos itens de serviço, soma automática em tempo real e campo de observações (nota de atendimento).
- Edição de orçamentos em modal (itens, validade e observações), com regra de negócio que redefine automaticamente o status para Pendente, exigindo uma nova aprovação do cliente após qualquer mudança.
- Listagem de orçamentos com busca, exclusão e filtro por abas: Todos, Pendentes e Aprovados.
- Tela de resumo do orçamento exibindo valores formatados, validade e observações registradas.
- Geração de PDF formatado pronto para salvar ou imprimir diretamente pelo celular.
- Envio pelo WhatsApp com mensagem pronta e link único em HTTPS para o cliente aprovar ou recusar a proposta pelo navegador.
- Página web pública de aprovação e recusa integrada diretamente ao banco de dados em produção.
- Servidor publicado em nuvem no Railway com Docker e PostgreSQL, além de aplicativo Android instalável via APK.


## Tecnologias usadas

O projeto está organizado nas seguintes pastas e arquivos principais:

- euempreendedor-app: aplicativo mobile desenvolvido com React Native, React, Expo (SDK 58), React Navigation, Expo Print, Expo Sharing e geração de APK via EAS Build.
- euempreendedor-api: servidor REST desenvolvido em Python com Django, Django REST Framework, django-cors-headers, Gunicorn e WhiteNoise. Também entrega a página web pública de aprovação do cliente.
- Banco de dados: SQLite no ambiente local de desenvolvimento e PostgreSQL em produção no Railway (conectado via dj-database-url e psycopg).
- Infraestrutura: container Docker para publicação no Railway com HTTPS automático.
- docs: imagens do protótipo, diagramas, relatórios e documentação do projeto.
- run_application.py: script na raiz para iniciar o servidor e o aplicativo juntos no modo local.


## Instalação

### Instalando o aplicativo no celular Android (via QR Code / APK)

Para instalar o EuEmpreendedor diretamente em um smartphone Android (já conectado ao servidor em produção no Railway), siga as etapas abaixo:

![QR Code para baixar o APK do EuEmpreendedor](docs/QRCODE%20APK%20EUEMPREENDEDOR.png)

1. Apontar a câmera do seu Smartphone Android para o QRCODE.
2. Ao ler o QRCODE, você será automaticamente redirecionado para o site da build no expo.dev.
3. Abaixo do texto escrito "Build Artifact" estará o arquivo do aplicativo no botão "Install", indicando que ao clicar, o arquivo será baixado para o seu smartphone.
4. Caso apareça o texto em tela escrito "O arquivo pode ser nocivo", apenas aperte a opção "Baixar mesmo assim" para finalizar o download do arquivo .apk.
5. Ao apertar no arquivo .apk para instalar, selecione a opção "Abrir com Instalador do pacote".
6. Habilite a opção de instalar aplicativos de fontes desconhecidas.
7. Após isso, o aplicativo já estará completamente instalado no seu smartphone.

### Instalação para desenvolvimento local

Caso queira rodar o código-fonte no computador, você vai precisar do Python 3, do Node.js e do aplicativo Expo Go instalado no celular.

#### 1. Baixando o projeto

    git clone https://github.com/figueiredojon/EuEmpreendedor.git
    cd EuEmpreendedor

#### 2. Instalando o servidor (pasta euempreendedor-api)

Abra o terminal na pasta euempreendedor-api, crie o ambiente virtual e instale as dependências:

    cd euempreendedor-api
    python -m venv venv
    .\venv\Scripts\activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py createsuperuser

#### 3. Instalando o aplicativo (pasta euempreendedor-app)

Em outro terminal, entre na pasta euempreendedor-app e instale os pacotes:

    cd euempreendedor-app
    npm install

Depois, confira ou crie o arquivo .env dentro da pasta euempreendedor-app.

Para conectar no servidor publicado em produção no Railway (funciona em qualquer rede Wi-Fi ou 4G):

    EXPO_PUBLIC_API_URL=https://euempreendedor-production.up.railway.app/api
    EXPO_PUBLIC_LOCAL_IP=https://euempreendedor-production.up.railway.app

Para conectar no servidor local rodando no seu computador (celular e computador precisam estar no mesmo Wi-Fi; consulte seu IP com ipconfig no Windows):

    EXPO_PUBLIC_API_URL=http://SEU_IP_DO_WIFI:8000/api
    EXPO_PUBLIC_LOCAL_IP=http://SEU_IP_DO_WIFI:8000


## Execução

### Modo produção (Railway + APK Android)

A API já está disponível em HTTPS no endereço abaixo:

    https://euempreendedor-production.up.railway.app

Com o APK instalado no celular Android, basta abrir o aplicativo e fazer login normalmente usando Wi-Fi ou dados móveis (4G). Para gerar uma nova versão do APK após alterações no código do aplicativo, rode dentro da pasta euempreendedor-app:

    eas build -p android --profile preview

### Modo desenvolvimento local

Jeito rápido (um único comando na pasta raiz do projeto):

    python run_application.py

Jeito manual (usando dois terminais):

No primeiro terminal, dentro de euempreendedor-api:

    .\venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000

No segundo terminal, dentro de euempreendedor-app:

    npx expo start -c

Depois é só ler o QR Code que aparece no terminal usando o aplicativo Expo Go no celular.


## Tabela de testes

| Teste | Funcionalidade | Como testar | Resultado |
| :--- | :--- | :--- | :--- |
| 01 | Login | Entrar com o usuário e senha cadastrados no Django | Abre o painel principal |
| 02 | Clientes | Criar um cliente, buscar pelo nome, editar e excluir | Atualiza na tela e no banco |
| 03 | Novo orçamento e observações | Escolher cliente, adicionar serviços, preencher observações e salvar | Soma o total e abre o resumo com as observações |
| 04 | Edição de orçamento | Editar itens, validade ou observações de um orçamento já salvo | Atualiza os dados e volta o status para Pendente |
| 05 | Busca e filtros | Pesquisar e alternar entre as abas Todos, Pendentes e Aprovados | Filtra a lista corretamente |
| 06 | Gerar PDF | Tocar em Gerar PDF na tela de resumo | Abre o documento formatado pronto para salvar ou imprimir |
| 07 | Enviar no WhatsApp | Tocar em Compartilhar na tela de resumo | Abre o WhatsApp com mensagem e link HTTPS prontos |
| 08 | Aprovação online em HTTPS | Abrir o link no navegador do celular e clicar em Aprovar ou Recusar | Atualiza o status no banco em produção e reflete no app |
| 09 | APK em rede móvel (4G) | Instalar o APK gerado pelo EAS Build e usar fora do Wi-Fi local | Conecta no servidor Railway em HTTPS sem erros |


## Lista de pendências

- Implementar arquitetura Offline-First com banco local SQLite no aparelho (expo-sqlite), permitindo cadastrar clientes e montar orçamentos sem internet com sincronização automática quando a conexão voltar.
- Salvar a sessão de forma segura no aparelho (expo-secure-store) para o usuário não precisar fazer login toda vez que abrir o aplicativo.
- Incluir a opção de envio de orçamentos por e-mail junto com o compartilhamento via WhatsApp.
- Criar a tela de histórico mensal consolidado agrupando os valores orçados, aprovados e recusados de cada mês.
- Criar a tela de cadastro de novos usuários diretamente pelo aplicativo.


## Integrantes

- Jonatas Santos Figueiredo (Matrícula: 2024 0253 2197)

Projeto desenvolvido para a disciplina de Programação de Dispositivos Móveis em Android, do curso de Ciência da Computação da UniFBV Wyden (Imbiribeira), sob orientação do Prof. Alex Cunha.
