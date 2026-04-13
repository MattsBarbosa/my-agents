# Agente Criador de Páginas (Figma para Antigravity) 🚀

O **Page Creator Agent** foi atualizado para atuar como uma ponte inteligente entre seus designs no Figma e o fluxo de desenvolvimento do Antigravity.

## Como o Agente Funciona

O agente agora segue um processo estruturado para garantir que o código seja gerado no lugar certo:

1.  **Captura de Identidade**: Ele solicita o link do Figma e informações contextuais (`themeName` e `designTitle`).
2.  **Screenshot Técnico**: Utiliza a `figmaTool` para baixar um print oficial do frame específico via API do Figma.
3.  **Handoff para Antigravity**: Em vez de apenas gerar o código no chat, ele utiliza a `antigravityBridgeTool` para:
    *   Criar/Garantir a existência do arquivo CSS de destino (ex: `assets/themes/alosh/css/page.css`).
    *   Gerar um arquivo `ANTIGRAVITY_TASK.md` que serve como "ticket de trabalho" para o Antigravity processar.

## Configuração do .env

Certifique-se de que as seguintes variáveis estão configuradas:

```env
OPENAI_API_KEY=...
FIGMA_API_TOKEN=...
TARGET_PROJECT_PATH=... # Caminho absoluto para a raiz do projeto 
```

## Guia de Uso Passo a Passo

1.  **Inicie o projeto**:
    ```bash
    npm run dev
    ```
2.  **Abra o Mastra Studio**: acesse `http://localhost:4111`.
3.  **Selecione o Agente**: Escolha o `page-creator-agent`.
4.  **Comande o Agente**: 
    - Envie: "Quero criar uma nova página a partir deste design: [LINK DO FIGMA]"
    - Responda às perguntas sobre o **Tema** (ex: `alosh`) e o **Título do Design** (ex: `Quem somos`).
5.  **Verifique o Resultado**: O agente confirmará que a tarefa foi enviada. O Antigravity então detectará o arquivo `ANTIGRAVITY_TASK.md` e começará a gerar o código.

---
*Nota: Este agente facilita a vida do desenvolvedor ao automatizar a captura visual e a organização de arquivos, evitando erros manuais de diretório.*
