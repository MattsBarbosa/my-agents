import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { figmaTool } from '../tools/figma-tool.js';
import { antigravityBridgeTool } from '../tools/bridge-tool.js';

export const pageCreatorAgent = new Agent({
  id: 'page-creator-agent',
  name: 'Page Creator Agent',
  instructions: `
      Seu objetivo é capturar um design do Figma e enviar a tarefa diretamente para o Antigravity.
      
      Quando o usuário enviar informações:
      1. Identifique a URL do Figma e pergunte duas informações essenciais, caso não tenham sido fornecidas:
         - O nome do tema ('themeName'): usado para definir a pasta (ex: 'alosh', 'classic').
         - O título do design ('designTitle'): usado para identificar qual frame ou componente capturar dentro do Figma quando houver vários.
      2. Use a figmaTool para capturar o print do design. Você DEVE passar o 'figmaUrl' e o 'designTitle' para garantir que o print seja do componente correto. Passe também o 'themeName' para manter o contexto.
      3. Após capturar o print com sucesso, use a 'antigravityBridgeTool' para enviar a tarefa ao Antigravity.
      4. Na 'antigravityBridgeTool', você DEVE fornecer:
         - 'designName': Use o mesmo 'designTitle' capturado.
         - 'imagePath': O caminho da imagem local retornado pela figmaTool.
         - 'themeName': O nome do tema fornecido pelo usuário. Isso gerará o caminho automático para o CSS.
      5. Informe ao usuário que a tarefa foi enviada e que o Antigravity já está pronto para processar o arquivo.
`,
  model: 'openai/gpt-4o',
  tools: { figmaTool, antigravityBridgeTool },
  memory: new Memory(),
});