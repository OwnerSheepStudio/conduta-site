# Publicação do site (conduta-site#1)

- **Domínio:** `ownersheep.com.br` (e `www`), ligado ao Worker `conduta-site` pelo painel da Cloudflare (o `wrangler.jsonc` não declara rotas).
- **Fonte:** `site/` no `master` deste repositório. Em 06/12/2026 os 52 arquivos de `site/` foram comparados byte a byte com o que está no ar: idênticos, incluindo `/`, `/en/`, `/es/`, `/conduta/policy` e `/conduta/account-deletion`.
- **Runtime:** Cloudflare Workers, só assets estáticos; `wrangler@4` via `npx` (sem build nem lockfile: não há dependências).
- **Responsável pela publicação:** Nikolas (aprovação explícita antes de cada deploy de produção).
- **Legado:** `conduta.html`, `privacy.html`, `terms.html`, `public/` e `vercel.json` na raiz são da landing antiga (Vercel) e **não** são publicados. Não usar como fonte.

## Fluxo

1. PR: o workflow `site` roda `tools/ci/check-site.sh` (rotas obrigatórias e referências locais) e `wrangler deploy --dry-run`.
2. Merge no `master`: roda o mesmo check.
3. Produção: **Actions → site → Run workflow** no `master`, `action=deploy`, `confirm=PUBLICAR-PRODUCAO`. A versão leva `commit <sha> run <id>` na mensagem e o ID da versão fica no resumo do run; o job confere as cinco rotas no ar.
4. Rollback: `wrangler versions list` (ou o histórico de runs) dá o ID da versão anterior; rode o workflow com `action=rollback` e `version_id=<id>`.

## Configuração pendente (uma vez)

- Criar o secret `CLOUDFLARE_API_TOKEN` (Workers Scripts:Edit na conta do Conduta) e o environment `production` no GitHub, de preferência com aprovação obrigatória.
- Ensaiar uma vez: deploy do `master` atual (sem mudança de conteúdo) e rollback para a versão anterior, anotando os IDs aqui.

## Versão web do jogo

- **Endereço:** `ownersheep.com.br/conduta/game/` (e `www`), Worker `conduta-game`, configurado em `jogo/wrangler.jsonc`. A rota é mais específica que o domínio do `conduta-site` e ganha dele.
- **Por que separado:** o deploy do site troca o conjunto inteiro de arquivos, e a build (~290 MB) não cabe no repositório.
- **Limite de 25 MiB por arquivo:** `jogo/preparar.py` divide os maiores e `jogo/worker.js` devolve cada um inteiro no endereço original.
- **Publicação:** manual, do computador que tem a build. O workflow `site` não publica o jogo.
- **Fora de buscadores:** todas as respostas levam `X-Robots-Tag: noindex`.
- **Camada na frente:** desde 28/12/2026 o Worker `conduta-game-gtm`, criado no painel pela conta do estúdio, atende `/conduta/game/*`, põe o Google Tag Manager e os ícones na página inicial e repassa o resto ao `conduta-game`. O `wrangler deploy` daqui publica a versão nova normalmente; as rotas com `*` não ficam mais no `jogo/wrangler.jsonc` porque o deploy terminava com erro de rota ocupada.
- **Rollback:** em `jogo/`, `npx wrangler@4 deployments list` e `npx wrangler@4 rollback <version-id>`. Para tirar do ar: `npx wrangler@4 delete` na mesma pasta.

| Data | Versão do jogo | Servidor do jogo | Version ID |
|---|---|---|---|
| 27/12/2026 | 0.4.87 | `development` | `28de394d-31a0-4a29-8662-94b2a67786ac` |
| 27/12/2026 | 0.4.87 (data de nascimento no celular) | `development` | `b1320ec4-3c4a-400a-9d30-7b0d5166072d` |
| 28/12/2026 | 0.4.89 (código da `develop` `69ed3a1e`) | `production` | `cd08d775-21a3-4712-9a57-fe2c57285a6e` |
| 31/12/2026 | 0.4.91 (código da `main` `852da7a5`, com `login.html`) | `production` | `14a36dff-dd62-4560-a036-34c2e2a5090a` |
| 31/12/2026 | 0.4.92 (código da `main` `ce6bc115`) | `production` | `196edc2b-d63c-41dd-a1d5-d85b8cf09771` |
