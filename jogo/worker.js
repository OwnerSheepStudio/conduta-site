// Entrega a versão web do Conduta. A Cloudflare limita cada arquivo a 25 MiB; os maiores
// são publicados em partes por preparar.py e remontados aqui, em sequência, sem guardar
// o arquivo inteiro na memória. partes.js é gerado junto: { caminho: { partes, bytes, hash } }.
import { ARQUIVOS } from "./dist-meta/partes.js";

const BASE = "/conduta/game";

export default {
  async fetch(request, env, ctx) {
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });

    const url = new URL(request.url);
    if (url.pathname === BASE) return Response.redirect(`${url.origin}${BASE}/${url.search}`, 301);
    if (!url.pathname.startsWith(`${BASE}/`)) return new Response("Not found", { status: 404 });

    const caminho = decodeURIComponent(url.pathname.slice(BASE.length + 1)) || "index.html";
    const grande = ARQUIVOS[caminho];
    return grande ? remontar(request, env, ctx, caminho, grande) : entregar(request, env, caminho);
  },
};

// Nomes com hash nunca mudam de conteúdo; os outros são revalidados a cada visita.
function cabecalhos(headers, caminho) {
  headers.set("Cache-Control", /_[0-9a-f]{32}\.bundle$/.test(caminho)
    ? "public, max-age=31536000, immutable" : "public, no-cache");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Robots-Tag", "noindex");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  return headers;
}

function urlDoAsset(request, caminho) {
  return new URL("/" + caminho.split("/").map(encodeURIComponent).join("/"), request.url);
}

async function entregar(request, env, caminho) {
  const resposta = await env.ASSETS.fetch(new Request(urlDoAsset(request, caminho), request));
  const headers = cabecalhos(new Headers(resposta.headers), caminho);
  return new Response(resposta.body, { status: resposta.status, headers });
}

function remontar(request, env, ctx, caminho, { partes, bytes, hash }) {
  const etag = `"${hash}"`;
  const headers = cabecalhos(new Headers({
    "Content-Type": "application/octet-stream",
    ETag: etag,
  }), caminho);

  const conhecido = request.headers.get("If-None-Match");
  if (conhecido && conhecido.split(",").some((v) => v.trim().replace(/^W\//, "") === etag))
    return new Response(null, { status: 304, headers });
  if (request.method === "HEAD") {
    headers.set("Content-Length", String(bytes));
    return new Response(null, { headers });
  }

  // O tamanho fixo faz a resposta sair com Content-Length e falhar se faltar uma parte.
  const { readable, writable } = new FixedLengthStream(bytes);
  ctx.waitUntil((async () => {
    try {
      for (const parte of partes) {
        const r = await env.ASSETS.fetch(urlDoAsset(request, parte));
        if (!r.ok) throw new Error(`${parte}: ${r.status}`);
        await r.body.pipeTo(writable, { preventClose: true });
      }
      await writable.close();
    } catch (erro) {
      console.error(erro);
      await writable.abort(erro).catch(() => {});
    }
  })());
  return new Response(readable, { headers });
}
