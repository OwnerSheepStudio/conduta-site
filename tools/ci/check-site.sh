#!/usr/bin/env bash
# Gate de PR do site: as rotas publicadas precisam existir em site/ antes de
# qualquer deploy, porque o deploy do Worker substitui o conjunto inteiro de
# arquivos (em 19/11/2026 isso derrubou /conduta/account-deletion por dois dias).
set -euo pipefail
cd "$(dirname "$0")/../.."
required=(
  site/index.html
  site/en/index.html
  site/es/index.html
  site/conduta/policy.html
  site/conduta/account-deletion.html
  site/conduta/terms.html
  site/ds-v2.css
)
fail=0
for f in "${required[@]}"; do
  if [[ ! -s "$f" ]]; then echo "FALTA: $f"; fail=1; fi
done
# Todo recurso local referenciado nas páginas precisa estar em site/.
while IFS= read -r ref; do
  path="site/${ref#/}"
  [[ -e "$path" ]] || { echo "REFERÊNCIA QUEBRADA: $ref"; fail=1; }
done < <(grep -rhoE '(src|href)="/[^"#?]+\.(css|js|svg|png|jpg|webp|ttf|woff2|ico)"' site --include='*.html' \
          | sed -E 's/^(src|href)="//; s/"$//' | sort -u)
if [[ $fail -ne 0 ]]; then exit 1; fi
echo "OK: ${#required[@]} rotas obrigatórias e todas as referências locais presentes."
