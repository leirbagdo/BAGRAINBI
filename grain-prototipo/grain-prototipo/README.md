# GRAIN — protótipo 0.1
Galeria pessoal inspirada no VSCO, com personalização e trilha sonora. Nome provisório. As seis imagens de exemplo são ilustrações originais procedurais.

## Executar
Requer Node.js 20 ou superior. Não há dependências externas. Abra a pasta que contém `package.json` no VS Code e execute `npm start`. Abra http://localhost:3000. Para encerrar, Ctrl+C. Em caso de porta ocupada, no PowerShell use `$env:PORT=3001; npm start`.

## Experimente
- Personalizar: nome, usuário, bio, três cores, seis paletas, tipografia e colunas. Salvar confirma; fechar restaura a última versão. O contraste texto/fundo é indicado, mas não há auditoria completa de acessibilidade. No celular, duas colunas.
- Publicar: JPEG/PNG/WebP até 15 MB na origem; redimensionamento até 1600 pixels e reencodificação JPEG no navegador. Limite de 2 MB por JPEG no servidor e 24 imagens no total. Clique para ampliar ou excluir. A conversão reduz metadados EXIF usuais, mas não é garantia de anonimização; conteúdo visual pode revelar dados pessoais.
- Música: cole link completo de faixa, álbum ou playlist em https://open.spotify.com/ e salve. O player oficial exige internet. Links encurtados não são aceitos. Reprodução depende do Spotify e pode ser limitada a prévias. Não há login Spotify nem importação de biblioteca. Documentação: https://developer.spotify.com/documentation/embeds/tutorials/creating-an-embed

## Estrutura
- `server.js`: HTTP nativo Node, API REST e validação básica.
- `public/`: HTML, CSS, JS e imagens locais.
- `data/state.json`: criado ao iniciar; perfil e fotos persistidos com substituição atômica. Faça backup antes de apagar ou modificar; remover o arquivo com o servidor desligado restaura a demonstração na próxima execução.
- `test/server.test.js`: teste de integração (`npm test`).

## Limites e próximos passos
Protótipo de perfil único, restrito ao localhost, sem autenticação e sem banco relacional. Não publicar na internet. Validação básica de assinatura e tamanho JPEG, sem decodificação completa no servidor. Não há concorrência entre processos nem recuperação automática. Não use dados pessoais ou fotos sensíveis. Para produção: autenticação/autorização, PostgreSQL, armazenamento de objetos, processamento seguro de imagens, limites por usuário, privacidade por padrão, bloqueio, denúncia, exclusão, testes de segurança e moderação, análise de termos Spotify. Sem credenciais ou API key.
