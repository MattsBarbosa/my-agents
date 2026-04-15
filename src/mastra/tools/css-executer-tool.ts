import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import process from 'node:process';
import fs from 'node:fs/promises';
import path from 'node:path';

export const cssExecuterTool = createTool({
  id: 'css-executer',
  description: 'Lê os arquivos HTML e print salvos na pasta temp da loja e escreve o CSS gerado no arquivo page.css do projeto real.',
  inputSchema: z.object({
    pathStore: z.string().describe('O path/nome da loja (ex: "alory")'),
    cssCode: z.string().describe('O código CSS completo a ser escrito no arquivo'),
    targetFilePath: z.string().optional().describe('Caminho manual opcional para o arquivo CSS'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    filePath: z.string(),
    message: z.string(),
  }),
  execute: async ({ pathStore, cssCode, targetFilePath }) => {
    const targetProjectPath = process.env.TARGET_PROJECT_PATH;
    if (!targetProjectPath) {
      throw new Error('TARGET_PROJECT_PATH não encontrado no arquivo .env');
    }

    // 1. Definir o caminho do arquivo CSS
    // Prioriza o caminho construído dinamicamente conforme regra: assets/themes/{pathStore}/css/page.css
    // A menos que um targetFilePath completo seja fornecido e contenha o pathStore
    let finalCssPath = path.join(targetProjectPath, 'assets', 'themes', pathStore, 'css', 'page.css');

    if (targetFilePath && targetFilePath.includes(pathStore)) {
      // Se o usuário passou um path manual que parece correto, podemos considerar, 
      // mas a instrução diz "ir direto para assets\themes\${pathStore}\css\page.css"
      console.log(`Usando lógica dinâmica para pathStore: ${pathStore}`);
    }

    try {
      // 2. Garantir que o diretório existe
      await fs.mkdir(path.dirname(finalCssPath), { recursive: true });

      // 3. Verificar se o arquivo existe para decidir entre sobrescrever ou anexar
      let fileExists = false;
      try {
        await fs.access(finalCssPath);
        fileExists = true;
      } catch (e) {
        // Arquivo não existe
      }

      if (fileExists) {
        // Se já existe, apenas adiciona o novo código ao final com um comentário separador
        const separator = `\n\n/* Nova estilização aplicada em ${new Date().toLocaleString('pt-BR')} */\n`;
        await fs.appendFile(finalCssPath, separator + cssCode, 'utf8');
        console.log(`CSS anexado com sucesso em: ${finalCssPath}`);
      } else {
        // Se não existe, cria o arquivo com o código
        await fs.writeFile(finalCssPath, cssCode, 'utf8');
        console.log(`Arquivo CSS criado e escrito com sucesso em: ${finalCssPath}`);
      }

      return {
        success: true,
        filePath: finalCssPath,
        message: fileExists
          ? `O novo estilo CSS foi anexado com sucesso ao arquivo ${path.join('assets', 'themes', pathStore, 'css', 'page.css')}.`
          : `O arquivo ${path.join('assets', 'themes', pathStore, 'css', 'page.css')} foi criado com a nova estilização.`,
      };
    } catch (error: any) {
      throw new Error(`Erro ao manipular o arquivo CSS: ${error.message}`);
    }
  },
});
