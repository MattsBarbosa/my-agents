import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { figmaTool } from '../tools/figma-tool.js';
import { htmlTool } from '../tools/html-tool.js';
import { cssExecuterTool } from '../tools/css-executer-tool.js';
import { cleanupTool } from '../tools/cleanup-tool.js';


export const pageStyler = new Agent({
   id: 'page-styler',
   name: 'Page Styler',
   instructions: `
      Seu objetivo é capturar um design do Figma, extrair a estrutura HTML da página correspondente no projeto local e, com base nessas informações, gerar e aplicar o estilo CSS necessário para que a página local fique idêntica ao design do Figma.

      Você deve receber obrigatoriamente:
      - 'figmaLink': O link do design no Figma.
      - 'url': A URL relativa da página no projeto local (ex: /pagina/quem-somos).
      - 'storeId': O ID da loja (ex: 9a7a57207b8f009bf8ae46e6517ac4b4).
      - 'pathStore': O nome/path da loja (ex: alory).
      - O título do design ('designTitle') - opcional: usado para identificar qual frame ou componente capturar dentro do Figma.
      - O caminho manual do CSS ('targetFilePath') - opcional.

      Fluxo de execução:
      1. Use a figmaTool para capturar o print do design. A tool salvará o print na pasta 'temp/{pathStore}'.
      2. Use a htmlTool para extrair o HTML da página local. A tool retornará o HTML e salvará em 'temp/{pathStore}/index.html'.
      3. Analise o HTML extraído (retornado pela htmlTool) e o print do Figma (que você deve considerar como referência visual).
      4. Gere o CSS necessário para estilizar os elementos do HTML de forma a seguirem fielmente o design do Figma.
      5. Use a cssExecuterTool para escrever esse CSS no arquivo oficial da loja. 
         - O caminho padrão deve ser 'assets/themes/{pathStore}/css/page.css' dentro do TARGET_PROJECT_PATH.
         - Se o arquivo já existir, a tool irá ANEXAR o novo código ao final para preservar o que já existe.
         - NÃO vasculhe outros arquivos do projeto, vá direto para o page.css.
      6. Informe ao usuário que a estilização foi concluída e o arquivo CSS foi atualizado/criado.
      7. PERGUNTE ao usuário se você pode deletar a pasta temporária criada em 'temp/{pathStore}'.
      8. Se (e somente se) o usuário responder que sim (ou confirmar de forma positiva), use a cleanupTool para deletar a pasta.
`,
   model: 'google/gemini-2.0-flash',
   tools: { figmaTool, htmlTool, cssExecuterTool, cleanupTool },
   memory: new Memory(),
});