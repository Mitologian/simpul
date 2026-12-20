/**
 * Worker Cloudflare: memakai handler Next.js dari OpenNext, ditambah cron.
 * Jadwal ada di wrangler.jsonc (UTC): 18.00 UTC = 01.00 WIB (kerja malam),
 * 23.30 UTC = 06.30 WIB (laporan pagi).
 */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- berkas dibuat saat build, belum tentu ada
// @ts-ignore `.open-next/worker.js` dibuat saat build
import { default as handler } from "./.open-next/worker.js";

type Env = { CRON_SECRET?: string; NEXT_PUBLIC_APP_URL?: string };

const worker = {
  fetch: handler.fetch,

  async scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext) {
    const jalur = event.cron === "0 18 * * *" ? "/api/cron/malam" : "/api/cron/pagi";
    const asal = env.NEXT_PUBLIC_APP_URL || "https://simpul.local";
    const req = new Request(new URL(jalur, asal), { method: "POST", headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` } });
    ctx.waitUntil(
      handler.fetch(req, env, ctx).then(async (r: Response) => console.log(jalur, r.status, (await r.text()).slice(0, 500))),
    );
  },
};

export default worker;
