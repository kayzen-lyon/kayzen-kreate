/**
 * Valide l'URL soumise : http(s) public uniquement. Bloque localhost, les
 * adresses IP privées ou réservées et les ports non standard, pour que le
 * navigateur distant ne serve pas de relais vers des réseaux internes.
 */
export type UrlCheck = { ok: true; url: string } | { ok: false; error: string };

const PRIVATE_V4 = [
  /^0\./,
  /^10\./,
  /^127\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^192\.0\.[02]\./,
  /^198\.51\.100\./,
  /^203\.0\.113\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^198\.1[89]\./,
  /^2(2[4-9]|[3-5]\d)\./,
];

export const checkUrl = (input: unknown): UrlCheck => {
  if (typeof input !== "string" || !input.trim()) return { ok: false, error: "Indiquez l'adresse d'un site." };
  let raw = input.trim();
  if (raw.length > 2048) return { ok: false, error: "Adresse trop longue." };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = `https://${raw}`;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, error: "Adresse illisible." };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, error: "Seules les adresses http et https sont acceptées." };
  if (u.username || u.password) return { ok: false, error: "Les identifiants dans l'adresse ne sont pas acceptés." };
  if (u.port && u.port !== "80" && u.port !== "443") return { ok: false, error: "Port non standard refusé." };
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!host.includes(".") || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    return { ok: false, error: "Seuls les sites publics peuvent être analysés." };
  }
  if (host.startsWith("[") || host.includes(":")) return { ok: false, error: "Les adresses IPv6 brutes ne sont pas acceptées." };
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) && PRIVATE_V4.some((r) => r.test(host))) {
    return { ok: false, error: "Seuls les sites publics peuvent être analysés." };
  }
  u.hash = "";
  return { ok: true, url: u.toString() };
};
