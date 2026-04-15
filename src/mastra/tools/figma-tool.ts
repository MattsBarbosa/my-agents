import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import process from 'node:process';
import fs from 'node:fs/promises';
import path from 'node:path';

export const figmaTool = createTool({
  id: 'get-figma-screenshot',
  description: 'Acessa um link do Figma, busca um design por título se necessário, captura um print do design e salva na pasta temp organizada por loja.',
  inputSchema: z.object({
    figmaUrl: z.string().describe('A URL do design no Figma'),
    designTitle: z.string().optional().describe('O título do design/frame específico (ex: "Quem somos")'),
    themeName: z.string().optional().describe('O nome do tema (ex: alosh, alory)'),
    pathStore: z.string().optional().describe('O path da loja (ex: alory)'),
    targetFilePath: z.string().optional().describe('O caminho manual onde o CSS será criado (opcional)'),
  }),
  outputSchema: z.object({
    imageUrl: z.string().describe('URL da imagem gerada pelo Figma'),
    localPath: z.string().describe('Caminho local onde o print foi salvo'),
    themeName: z.string().optional().describe('O nome do tema'),
    pathStore: z.string().optional().describe('O path da loja'),
    targetFilePath: z.string().optional().describe('O caminho do arquivo destino'),
    message: z.string(),
  }),
  execute: async ({ figmaUrl, designTitle, themeName, pathStore, targetFilePath }) => {
    const figmaToken = process.env.FIGMA_API_TOKEN;

    if (!figmaToken) {
      throw new Error('FIGMA_API_TOKEN não configurado no .env');
    }

    try {
      const url = new URL(figmaUrl);
      const pathParts = url.pathname.split('/');
      
      // Busca a chave do arquivo (file key) na URL
      const designIndex = pathParts.indexOf('design');
      const fileIndex = pathParts.indexOf('file');
      const idx = designIndex !== -1 ? designIndex : fileIndex;
      const fileKey = idx !== -1 ? pathParts[idx + 1] : null;

      if (!fileKey) {
        throw new Error('Não foi possível extrair a chave do arquivo da URL do Figma');
      }

      let nodeId = url.searchParams.get('node-id')?.replace('-', ':');

      // Se um título foi fornecido, buscar o ID do nó pelo nome
      if (designTitle) {
        console.log(`Buscando design com título: ${designTitle}`);
        const fileResponse = await fetch(`https://api.figma.com/v1/files/${fileKey}`, {
          headers: { 'X-Figma-Token': figmaToken },
        });

        if (!fileResponse.ok) {
          throw new Error(`Erro ao buscar estrutura do arquivo: ${fileResponse.statusText}`);
        }

        const fileData = await fileResponse.json();
        
        // Função para achar todos os nós que batem com o nome para podermos priorizar containers
        const findNodesByName = (node: any, name: string, results: any[] = []): any[] => {
          if (node.name && node.name.toLowerCase().trim() === name.toLowerCase().trim()) {
            results.push(node);
          }
          if (node.children) {
            for (const child of node.children) {
              findNodesByName(child, name, results);
            }
          }
          return results;
        };

        const foundNodes = findNodesByName(fileData.document, designTitle);
        
        if (foundNodes.length > 0) {
          // Prioriza containers (Frames, Components, etc.) para evitar pegar apenas o nó de texto do título
          const containers = foundNodes.filter(n => 
            ['FRAME', 'COMPONENT', 'INSTANCE', 'SECTION', 'GROUP'].includes(n.type)
          );

          // Pega o maior container se houver mais de um, ou o primeiro nó encontrado
          const bestNode = containers.length > 0 
            ? containers.reduce((prev, curr) => {
                const prevArea = (prev.absoluteBoundingBox?.width || 0) * (prev.absoluteBoundingBox?.height || 0);
                const currArea = (curr.absoluteBoundingBox?.width || 0) * (curr.absoluteBoundingBox?.height || 0);
                return currArea > prevArea ? curr : prev;
              })
            : foundNodes[0];

          nodeId = bestNode.id;
          console.log(`Encontrado melhor nó para "${designTitle}" (tipo: ${bestNode.type}, id: ${nodeId})`);
        } else {
          console.warn(`Aviso: Design "${designTitle}" não encontrado. Usando nó da URL ou primeiro do arquivo.`);
        }
      }

      // 1. Obter a imagem via API do Figma
      const apiUrl = `https://api.figma.com/v1/images/${fileKey}?ids=${nodeId || ''}&format=png&scale=2`;
      
      const response = await fetch(apiUrl, {
        headers: { 'X-Figma-Token': figmaToken },
      });

      if (!response.ok) {
        throw new Error(`Erro na API do Figma: ${response.statusText}`);
      }

      const data = await response.json();
      const images = data.images || {};
      const imageUrl = nodeId ? images[nodeId] : Object.values(images)[0] as string;

      if (!imageUrl) {
        throw new Error('Nenhuma imagem foi gerada para este design. Verifique o ID do nó.');
      }

      // 2. Salvar a imagem localmente
      const imageResponse = await fetch(imageUrl);
      const arrayBuffer = await imageResponse.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Usando pasta temp como solicitado nas instruções do agente, mas garantindo robustez no path
      const tempDir = path.join(process.cwd(), 'temp');
      const storeDir = pathStore ? path.join(tempDir, pathStore) : tempDir;
      await fs.mkdir(storeDir, { recursive: true });
      
      const fileName = `design-${Date.now()}.png`;
      const localPath = path.join(storeDir, fileName);
      await fs.writeFile(localPath, buffer);

      const relativePath = pathStore ? `temp/${pathStore}/${fileName}` : `temp/${fileName}`;

      return {
        imageUrl,
        localPath: relativePath,
        themeName,
        pathStore,
        targetFilePath,
        message: `Print do design "${designTitle || 'principal'}" capturado com sucesso e salvo em ${relativePath}!`,
      };
    } catch (error: any) {
      throw new Error(`Erro ao capturar print: ${error.message}`);
    }
  },
});

