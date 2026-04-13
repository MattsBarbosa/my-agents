# Page Creator Agent 👗✨

Bem-vindo ao **Page Creator**, o seu agente inteligente construído com o framework [Mastra](https://mastra.ai/). Este projeto foi desenhado para automatizar o fluxo de captura de designs do Figma e transformá-los em código através da integração com o Antigravity.

## 🚀 Como Executar o Projeto

### Pré-requisitos
- Node.js (v22.13.0 ou superior)
- Tokens de API configurados no `.env`

### 1. Configuração do Ambiente
Crie um arquivo `.env` na raiz do projeto (use o `.env.example`) e adicione as seguintes chaves:

```env
OPENAI_API_KEY=seu_token_aqui
FIGMA_API_TOKEN=seu_token_aqui
TARGET_PROJECT_PATH=caminho_para_o_projeto_onde_o_codigo_sera_gerado
```

### 2. Instalação
Instale as dependências necessárias:
```bash
npm install
```

### 3. Execução
Inicie o servidor de desenvolvimento do Mastra:
```bash
npm run dev
```

O **Mastra Studio** estará disponível em [http://localhost:4111](http://localhost:4111).

---

## 🤖 Como Usar o Agente (Page Creator)

O **Page Creator Agent** automatiza o processo de "bridge" entre o design e o código final.

### O Fluxo de Trabalho:
1. **Envie um Link do Figma**: O usuário envia a URL de um design ou componente.
2. **Informações Necessárias**: O agente perguntará por:
   - `themeName`: O nome do tema (ex: `alosh`, `classic`). Isso define onde o CSS será gerado.
   - `designTitle`: O nome do frame/componente dentro do Figma para captura precisa.
3. **Captura Automática**: O agente usa o `figmaTool` para tirar um screenshot real do design indicado.
4. **Ponte para o Antigravity**: O agente aciona o `antigravityBridgeTool`, que cria uma tarefa em `ANTIGRAVITY_TASK.md` no seu projeto destino, preparando tudo para a geração do código.

### Exemplo de Interação:
> **Usuário:** "Quero criar a página de Quem Somos baseada nesse link do Figma: [URL]"
>
> **Agente:** "Com certeza! Para qual tema este design deve ser aplicado? (ex: alosh)"
>
> **Usuário:** "alosh"
>
> **Agente:** "Perfeito. Já capturei o screenshot do design e enviei a tarefa para o Antigravity. O arquivo `page.css` já foi preparado em `assets/themes/alosh/css/page.css`."

---

## 📂 Estrutura do Projeto

- `src/mastra/agents/`: Contém a definição da lógica e instruções do `pageCreatorAgent`.
- `src/mastra/tools/`: Ferramentas personalizadas (`figma-tool` e `bridge-tool`).
- `src/mastra/public/screenshots/`: Pasta onde as capturas do Figma são salvas localmente.
- `src/mastra/index.ts`: Ponto de entrada que registra os agentes e configurações do Mastra.

---

## 🛠️ Tecnologias Utilizadas
- **Mastra Framework**: Orquestração de agentes e ferramentas.
- **Puppeteer**: Captura de tela via API do Figma.
- **OpenAI GPT-4o**: Cérebro do agente para entendimento de contexto.
- **Zod**: Validação de esquemas de entrada/saída das ferramentas.
