import http from "node:http";
import { readFileSync } from "node:fs";
import { write } from "./writer.mjs";
let busy = false;
http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.url === "/" && req.method === "GET") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end(readFileSync("dist/index.html"));
    }
    if (
      req.url != "/scene" ||
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json"
    ) {
      res.writeHead(404);
      return res.end();
    }
    if (busy) {
      res.writeHead(429);
      return res.end();
    }
    let payload = "";
    try {
      req.setEncoding("utf8");
      for await (const chunk of req) {
        payload += chunk;
        if (payload.length > 7000) throw Error();
      }
      const { turns, scene, request, question } = JSON.parse(payload);
      if (
        typeof request !== "string" ||
        !request.trim() ||
        !Array.isArray(turns) ||
        !turns.length ||
        !turns.every((t) => typeof t === "string") ||
        typeof scene !== "string" ||
        typeof question !== "string"
      )
        throw Error();
      if (busy) {
        res.writeHead(429);
        return res.end();
      }
      busy = true;
      const controller = new AbortController();
      res.on("close", () => controller.abort());
      res.writeHead(200, {
        "Content-Type": "application/x-ndjson",
        "X-Accel-Buffering": "no",
      });
      const send = (v) => res.write(JSON.stringify(v) + "\n");
      try {
        send({ waiting: true });
        const result = await write(
          { turns, scene, request, question },
          (delta) => send({ delta }),
          controller.signal,
        );
        send({ result });
      } catch (e) {
        console.log(e.message.slice(0, 80));
        send({
          error:
            e.message === "length"
              ? "입력 내용을 조금 줄여 주세요."
              : "장면을 마치지 못했어요. 다시 시도해 주세요.",
        });
      } finally {
        busy = false;
        res.end();
      }
    } catch {
      res.writeHead(400);
      res.end();
    }
  })
  .listen(3000, "0.0.0.0", () => console.log("Scene ready"));
