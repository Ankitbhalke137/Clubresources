import type { IncomingMessage, ServerResponse } from 'node:http';
import app from '../app.js';

/**
 * Vercel Node.js function entry point.
 * Converts the Node request/response into a Web `Request`/`Response`
 * so the same Hono app runs locally and on Vercel.
 */
export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  const protocol = (req.headers['x-forwarded-proto'] as string) || 'https';
  const host = req.headers.host || 'localhost';
  const url = new URL(req.url || '/', `${protocol}://${host}`);
  const method = (req.method || 'GET').toUpperCase();

  let body: BodyInit | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    if (req.body !== undefined && req.body !== null) {
      body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    } else {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      body = Buffer.concat(chunks);
    }
  }

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
    else if (value !== undefined) headers.set(key, String(value));
  }

  const response = await app.fetch(new Request(url.toString(), { method, headers, body }));

  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(Buffer.from(await response.arrayBuffer()));
}
