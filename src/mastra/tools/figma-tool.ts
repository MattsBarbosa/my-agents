import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import process from 'node:process';
import fs from 'node:fs/promises';
import path from 'node:path';

export const figmaTool = createTool({
  id: 'get-figma-screenshot',
  description: 'Acessa um link do Figma, busca um design por título se necessário, e captura um print.',
  inputSchema: z.object({
    figmaUrl: z.string().describe('A URL do design no Figma'),
    designTitle: z.string().optional().describe('O título do design/frame específico (ex: "Hero Section")'),
    themeName: z.string().optional().describe('O nome do tema (ex: alosh, classic)'),
    targetFilePath: z.string().optional().describe('O caminho manual onde o CSS será criado (opcional)'),
  }),
  outputSchema: z.object({
    imageUrl: z.string().describe('URL da imagem gerada pelo Figma'),
    localPath: z.string().describe('Caminho local onde o print foi salvo'),
    themeName: z.string().optional().describe('O nome do tema'),
    targetFilePath: z.string().optional().describe('O caminho do arquivo destino'),
    message: z.string(),
  }),
  execute: async ({ figmaUrl, designTitle, themeName, targetFilePath }) => {
    const figmaToken = process.env.FIGMA_API_TOKEN;

    if (!figmaToken) {
      throw new Error('FIGMA_API_TOKEN não configurado no .env');
    }

    try {
      const url = new URL(figmaUrl);
      const pathParts = url.pathname.split('/');
      const designIndex = pathParts.indexOf('design');
      const fileKey = pathParts[designIndex + 1];
      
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
        
        // Função recursiva para achar o nó pelo nome
        const findNodeByName = (node: any, name: string): any => {
          if (node.name && node.name.toLowerCase() === name.toLowerCase()) {
            return node;
          }
          if (node.children) {
            for (const child of node.children) {
              const found = findNodeByName(child, name);
              if (found) return found;
            }
          }
          return null;
        };

        const foundNode = findNodeByName(fileData.document, designTitle);
        if (foundNode) {
          nodeId = foundNode.id;
          console.log(`Encontrado nó "${designTitle}" com ID: ${nodeId}`);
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
        throw new Error('Nenhuma imagem foi gerada para este design');
      }

      // 2. Salvar a imagem localmente
      const imageResponse = await fetch(imageUrl);
      const arrayBuffer = await imageResponse.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const publicDir = path.join(process.cwd(), 'src', 'mastra', 'public', 'screenshots');
      await fs.mkdir(publicDir, { recursive: true });
      
      const fileName = `design-${Date.now()}.png`;
      const localPath = path.join(publicDir, fileName);
      await fs.writeFile(localPath, buffer);

      return {
        imageUrl,
        localPath: `src/mastra/public/screenshots/${fileName}`,
        themeName,
        targetFilePath,
        message: `Print do design "${designTitle || 'principal'}" capturado com sucesso!`,
      };
    } catch (error: any) {
      throw new Error(`Erro ao capturar print: ${error.message}`);
    }
  },
});
