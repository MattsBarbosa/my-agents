import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import process from 'node:process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { exec } from 'node:child_process';
import puppeteer from 'puppeteer';

export const htmlTool = createTool({
  id: 'html-tool',
  description: 'Atualiza o arquivo stores.js com o storeId e pathStore fornecidos, garante que o projeto está rodando, acessa a URL especificada e extrai o HTML do elemento "#app .page", salvando-o em uma pasta temporária.',
  inputSchema: z.object({
    storeId: z.string().describe('O ID da loja (ex: "9a7a57207b8f009bf8ae46e6517ac4b4")'),
    pathStore: z.string().describe('O path da loja (ex: "alory")'),
    url: z.string().describe('A URL relativa da página (ex: "/pagina/quem-somos")'),
  }),
  outputSchema: z.object({
    htmlContent: z.string().describe('O conteúdo HTML extraído do elemento selecionado'),
    filePath: z.string().describe('O caminho para o arquivo HTML salvo localmente'),
    message: z.string(),
  }),
  execute: async ({ storeId, pathStore, url }) => {
    const targetProjectPath = process.env.TARGET_PROJECT_PATH;
    if (!targetProjectPath) {
      throw new Error('TARGET_PROJECT_PATH não encontrado no arquivo .env');
    }

    const storesJsPath = path.join(targetProjectPath, 'stores.js');

    try {
      // 1. Atualizar o arquivo stores.js
      let storesJsContent = await fs.readFile(storesJsPath, 'utf8');
      
      const newConfigLine = `let pathStore = '${pathStore}'; let storeId = '${storeId}';`;
      
      const lines = storesJsContent.split('\n');
      const exportIndex = lines.findIndex(line => line.includes('export { storeId, pathStore }'));
      
      if (exportIndex !== -1) {
        // Comenta definições anteriores que não estejam comentadas
        const updatedLines = lines.map((line, idx) => {
          if (idx < exportIndex && (line.includes('let pathStore') || line.includes('let storeId')) && !line.trim().startsWith('//')) {
            return `// ${line}`;
          }
          return line;
        });
        
        // Insere a nova configuração logo antes do export
        updatedLines.splice(exportIndex, 0, newConfigLine);
        storesJsContent = updatedLines.join('\n');
      } else {
        // Fallback caso não encontre o export (não esperado dado o arquivo atual)
        storesJsContent += `\n${newConfigLine}\nexport { storeId, pathStore }`;
      }

      await fs.writeFile(storesJsPath, storesJsContent);
      console.log(`Arquivo stores.js atualizado com pathStore: ${pathStore} e storeId: ${storeId}`);

      // 2. Verificar se o projeto já está rodando (porta 3000)
      let isRunning = false;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        const resp = await fetch('http://localhost:3000', { signal: controller.signal });
        if (resp.status >= 200 && resp.status < 500) {
          isRunning = true;
          console.log('Projeto já está rodando na porta 3000.');
        }
        clearTimeout(timeoutId);
      } catch (e) {
        console.log('Projeto não parece estar rodando.');
      }

      if (!isRunning) {
        const isMac = process.platform === 'darwin';
        const baseCommand = isMac ? 'yarn dev' : 'npx nuxt';
        const nodeVersion = '16.20.2';
        const command = `nvm use ${nodeVersion} && ${baseCommand}`;
        
        console.log(`Tentando iniciar o projeto com "${command}" (${isMac ? 'Mac' : 'Windows'})...`);
        
        exec(command, { cwd: targetProjectPath }, (error) => {
          if (error) {
            console.error(`Erro ao tentar rodar o projeto (${command}): ${error.message}`);
          }
        });
      }
        
        
      // 3. Aguarda o servidor ficar pronto e o projeto carregar (até 2 minutos)
      console.log('Aguardando o projeto carregar totalmente na porta 3000 (até 2 minutos)...');
      let ready = false;
      const startTime = Date.now();
      const maxWait = 120000; // 2 minutos

      while (Date.now() - startTime < maxWait) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 3000);
          const resp = await fetch('http://localhost:3000', { signal: controller.signal });
          const text = await resp.text();
          clearTimeout(timeoutId);
          
          // Verifica se o servidor retornou 200 e se o corpo não parece ser apenas a tela de build do Nuxt
          // Procuramos por IDs comuns como 'app' ou '__nuxt' ou '__layout'
          if (resp.status === 200 && (text.includes('id="app"') || text.includes('id="__nuxt"') || text.includes('id="__layout"'))) {
            ready = true;
            console.log('Projeto carregado e pronto para acesso!');
            break;
          } else if (resp.status === 200) {
            console.log('Servidor respondeu, mas o projeto ainda parece estar compilando...');
          }
        } catch (e) {
          // Servidor ainda não está aceitando conexões
        }
        await new Promise(resolve => setTimeout(resolve, 3000));
      }

      if (!ready) {
        console.warn('Aviso: O projeto não carregou completamente após 2 minutos. Prosseguindo com Puppeteer para tentar capturar o conteúdo...');
      } else {
        // Folga final para garantir que o JS inicial do Nuxt começou a rodar
        await new Promise(resolve => setTimeout(resolve, 3000));
      }

      // 4. Acessar a URL e extrair o HTML
      const browser = await puppeteer.launch({ 
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'] 
      });
      const page = await browser.newPage();
      
      const fullUrl = `http://localhost:3000${url.startsWith('/') ? '' : '/'}${url}`;
      console.log(`Navegando para: ${fullUrl}`);
      
      try {
        await page.goto(fullUrl, { waitUntil: 'networkidle0', timeout: 90000 });
      } catch (err: any) {
        console.warn(`Erro na navegação Puppeteer (networkidle0): ${err.message}. Tentando networkidle2...`);
        try {
          await page.goto(fullUrl, { waitUntil: 'networkidle2', timeout: 30000 });
        } catch (e) {
          console.error('Falha crítica na navegação Puppeteer.');
        }
      }

      // Esperar pelo elemento principal da página (aumentado para 60s)
      try {
        await page.waitForSelector('#app .page', { timeout: 60000 });
      } catch (e) {
        console.warn('Timeout aguardando #app .page após 60s. Continuando para ver o que tem.');
      }

      const elementHtml = await page.evaluate(() => {
        const el = document.querySelector('#app .page');
        return el ? el.outerHTML : null;
      });

      await browser.close();

      if (!elementHtml) {
        throw new Error(`Não foi possível encontrar o elemento "#app .page" na URL ${fullUrl}. Verifique se o projeto está rodando corretamente.`);
      }

      // 5. Salvar o HTML
      const tempDir = path.join(process.cwd(), 'temp', pathStore);
      await fs.mkdir(tempDir, { recursive: true });
      
      const fileName = 'index.html';
      const filePath = path.join(tempDir, fileName);
      await fs.writeFile(filePath, elementHtml);

      const relativePath = `temp/${pathStore}/${fileName}`;
      console.log(`HTML salvo em: ${relativePath}`);

      return {
        htmlContent: elementHtml,
        filePath: relativePath,
        message: `HTML extraído com sucesso de ${url} para a loja "${pathStore}"!`,
      };

    } catch (error: any) {
      throw new Error(`Erro na execução da html-tool: ${error.message}`);
    }
  },
});
