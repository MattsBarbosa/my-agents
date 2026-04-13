import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import process from 'node:process';
import fs from 'node:fs/promises';
import path from 'node:path';

export const antigravityBridgeTool = createTool({
  id: 'send-to-antigravity',
  description: 'Envia uma solicitação direta para o Antigravity criar código.',
  inputSchema: z.object({
    designName: z.string().describe('Nome do design/componente'),
    imagePath: z.string().describe('Caminho local da imagem capturada'),
    themeName: z.string().optional().describe('O nome do tema (ex: alosh, classic)'),
    targetFilePath: z.string().optional().describe('Caminho manual onde o CSS deve ser criado (ignora themeName se fornecido)'),
    context: z.string().optional().describe('Contexto adicional para o Antigravity'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
  }),
  execute: async ({ designName, imagePath, themeName, targetFilePath, context }) => {
    try {
      // Pega o caminho do projeto alvo do .env ou usa o diretório atual como fallback
      const targetRoot = process.env.TARGET_PROJECT_PATH || process.cwd();

      // Reconstrói o caminho do arquivo baseado no tema se targetFilePath não for fornecido
      let finalFilePath = targetFilePath;
      if (!finalFilePath && themeName) {
        finalFilePath = path.join('assets', 'themes', themeName, 'css', 'page.css');
      }

      if (!finalFilePath) {
        throw new Error('Você deve fornecer o themeName ou um targetFilePath manual.');
      }

      // Resolve o caminho absoluto da imagem para garantir que o Antigravity a encontre
      const absoluteImagePath = path.isAbsolute(imagePath)
        ? imagePath
        : path.join(process.cwd(), imagePath);

      const taskContent = `
# TAREFA PARA ANTIGRAVITY

O agente PageCreator solicitou a criação de código:

- **Design:** ${designName}
- **Imagem de referência:** ${absoluteImagePath}
- **Arquivo destino:** ${finalFilePath} (dentro de ${targetRoot})
- **Contexto adicional:** ${context || 'Nenhum'}

---
Antigravity, processe a imagem fornecida e gere a estilização necessária.

Regras:
- Ignore completamente o header e o footer.
- Gere a URL da página com base no nome do design.
  Exemplo:
    - "quem somos" → http://localhost:3000/pagina/quem-somos
    - "seja um revendedor" → http://localhost:3000/pagina/seja-um-revendedor

- Identifique automaticamente:
  - storeId
  - pathStore

  Com base no nome do tema presente no caminho do arquivo de destino.
  Exemplo:
    - Caminho: assets/themes/alory/css/page.css
    - Tema: alory

- Capture o html da pagina:
    -utilize a url local, ex: http://localhost:3000/pagina/quem-somos
    -acesse a loja localmente com o storeId e pathStore
    -copie o html e estilize a pagina baseado na estrutura.
`;

      const taskPath = path.join(targetRoot, 'ANTIGRAVITY_TASK.md');

      // Resolve o caminho absoluto do arquivo destino para garantir que ele existe
      const absoluteTargetFilePath = path.isAbsolute(finalFilePath)
        ? finalFilePath
        : path.join(targetRoot, finalFilePath);

      // Garante que o diretório do arquivo destino existe e cria o arquivo se não existir
      await fs.mkdir(path.dirname(absoluteTargetFilePath), { recursive: true });
      try {
        await fs.access(absoluteTargetFilePath);
      } catch {
        // Se o arquivo não existe, cria um arquivo vazio
        await fs.writeFile(absoluteTargetFilePath, '/* Arquivo criado pelo PageCreator Agent */\n');
        console.log(`Arquivo criado: ${absoluteTargetFilePath}`);
      }

      // Garante que o diretório da task existe
      await fs.mkdir(path.dirname(taskPath), { recursive: true });

      await fs.writeFile(taskPath, taskContent);

      return {
        success: true,
        message: `Comando enviado para o projeto. Arquivo destino garantido em: ${finalFilePath}`,
      };
    } catch (error: any) {
      throw new Error(`Erro ao enviar comando para o Antigravity: ${error.message}`);
    }
  },
});
