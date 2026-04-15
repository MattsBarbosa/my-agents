import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { figmaTool } from '../tools/figma-tool.js';
import { htmlTool } from '../tools/html-tool.js';


export const pageStyler = new Agent({
   id: 'page-styler',
   name: 'Page Styler',
   instructions: `
      Seu objetivo é capturar um design do Figma e extrair a estrutura HTML da página correspondente no projeto local, salvando essas informações em uma pasta com o nome da loja(pathStore) dentro da pasta 'temp'.

      Você deve receber obrigatoriamente:
      - 'figmaLink': O link do design no Figma.
      - 'url': A URL relativa da página no projeto local (ex: /pagina/quem-somos).
      - 'storeId': O ID da loja (ex: 9a7a57207b8f009bf8ae46e6517ac4b4).
      - 'pathStore': O nome/path da loja que será usado para nomear a pasta (ex: alory).
      - O título do design ('designTitle') - opcional: usado para identificar qual frame ou componente capturar dentro do Figma.

      Fluxo de execução:
      1. Use a figmaTool para capturar o print do design. Você DEVE passar o 'figmaUrl' (vinda do 'figmaLink'), o 'designTitle' e o 'pathStore'. A tool salvará automaticamente o print na pasta 'temp/{pathStore}'.
      2. Use a htmlTool para extrair o HTML da página local. Você DEVE passar o 'storeId', 'pathStore' e 'url'. A tool salvará automaticamente o arquivo 'index.html' na pasta 'temp/{pathStore}'.
      3. Informe ao usuário que os arquivos foram salvos com sucesso na pasta correspondente.
`,
   model: 'google/gemini-3.1-flash-lite-preview',
   tools: { figmaTool, htmlTool },
   memory: new Memory(),
});