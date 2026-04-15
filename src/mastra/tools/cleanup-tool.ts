import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

export const cleanupTool = createTool({
  id: 'cleanup-temp-files',
  description: 'Deleta a pasta temporária de uma loja específica dentro do diretório temp.',
  inputSchema: z.object({
    pathStore: z.string().describe('O nome/path da loja cuja pasta será deletada (ex: alory)'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
  }),
  execute: async ({ pathStore }) => {
    try {
      const tempDir = path.join(process.cwd(), 'temp');
      const storeDir = path.join(tempDir, pathStore);

      // Verifica se a pasta existe antes de tentar deletar
      try {
        await fs.access(storeDir);
      } catch {
        return {
          success: true,
          message: `A pasta 'temp/${pathStore}' não existe ou já foi deletada.`,
        };
      }

      // Deleta a pasta e todo seu conteúdo recursivamente
      await fs.rm(storeDir, { recursive: true, force: true });

      return {
        success: true,
        message: `Pasta 'temp/${pathStore}' deletada com sucesso.`,
      };
    } catch (error: any) {
      throw new Error(`Erro ao deletar pasta temporária: ${error.message}`);
    }
  },
});
