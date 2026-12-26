// Keep all origin requests on the managed Pages hostname, even during DNS changes.
const origin = "https://smellyd.github.io/RangerWebsite/";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!["GET", "HEAD"].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    if (url.protocol !== "https:" || url.hostname !== "rangergasco.com") {
      return Response.redirect("https://rangergasco.com" + url.pathname + url.search, 301);
    }

    // The site is static. Never forward visitor cookies, credentials or query strings.
    const target = new URL(origin + url.pathname.slice(1));
    if (!target.href.startsWith(origin) || /%2f|%5c/i.test(target.pathname)) {
      return new Response(null, { status: 404 });
    }
    if (target.pathname.endsWith("/")) target.pathname += "index.html";
    // Isolate the managed origin from redirects cached before the domain cutover.
    target.search = "?origin=pages";
    let upstream;
    try {
      upstream = await fetch(target.href, {
        method: request.method,
        cf: { cacheTtlByStatus: { "301-599": -1 } },
        redirect: "manual",
        signal: AbortSignal.timeout(8000)
      });
    } catch {
      // Temporary network or certificate failure. Use the bundled release below.
    }

    if (upstream?.ok) {
      const result = new Response(upstream.body, upstream);
      result.headers.set("X-Ranger-Origin", "github-pages");
      result.headers.delete("set-cookie");
      return result;
    }
    const location = upstream?.headers.get("location")?.split("?")[0];
    if (upstream?.status === 301 && !url.pathname.endsWith("/") &&
        location === target.origin + target.pathname + "/") {
      url.pathname += "/";
      return Response.redirect(url.href, 301);
    }
    if (upstream && upstream.status >= 400 && upstream.status < 500 &&
        upstream.status !== 429) {
      return upstream;
    }
    // Never follow a redirect back to the public hostname.
    const backup = await env.ASSETS.fetch(request);
    const result = new Response(backup.body, backup);
    result.headers.set("X-Ranger-Fallback", "93dc121");
    result.headers.set("Cache-Control", "no-store");
    return result;
  }
};
