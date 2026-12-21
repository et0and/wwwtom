import { Option, Schema } from "effect";
import { tenantFromValue } from "@tom/utils/config";

const LOCAL_ORIGINS: ReadonlySet<string> = new Set([
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5174",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
]);

const TomServiceSchema = Schema.Literals(["cms", "adapter", "api", "web"]);

const SophieServiceSchema = Schema.Literals(["cms", "adapter", "api", "web", "sophie"]);

const StageSchema = Schema.Literals(["dev", "staging"]);

const isTomService = (value: string): boolean => Schema.is(TomServiceSchema)(value);

const isSophieService = (value: string): boolean => Schema.is(SophieServiceSchema)(value);

const isStage = (value: string): boolean => Schema.is(StageSchema)(value);

export const TenantSchema = Schema.Literals(["tom", "sophie"]);
export type Tenant = typeof TenantSchema.Type;

export { tenantFromValue };

export const allowLocalOriginsForAdapter = (adapterUrl: string | undefined): boolean => {
  if (adapterUrl === undefined || adapterUrl === "") return false;
  const url = Schema.decodeOption(Schema.URLFromString)(adapterUrl);
  if (Option.isNone(url)) return false;
  if (url.value.protocol !== "http:") return false;
  const hostname = url.value.hostname.toLowerCase();
  return hostname === "localhost" || hostname === "127.0.0.1";
};

const TOM_EXACT_HOSTS: ReadonlySet<string> = new Set([
  "tom.so",
  "cms.tom.so",
  "adapter.tom.so",
  "api.tom.so",
  "web.tom.so",
]);

const SOPHIE_EXACT_HOSTS: ReadonlySet<string> = new Set([
  "sophie.st",
  "www.sophie.st",
  "cms.sophie.st",
  "adapter.sophie.st",
  "api.sophie.st",
]);

const PrNumberSchema = Schema.decodeTo(Schema.Int.check(Schema.isGreaterThan(0)))(
  Schema.FiniteFromString,
);
const prNumber = (value: string): boolean =>
  Option.isSome(Schema.decodeOption(PrNumberSchema)(value));

const isStagePrefix = (prefix: string, isService: (value: string) => boolean): boolean => {
  const parts = prefix.split("-");
  const head = parts[0];
  if (head === undefined) return false;
  if (isStage(head)) return parts.length === 2 && isService(parts[1] ?? "");
  if (head !== "pr" || parts.length !== 3) return false;
  return prNumber(parts[1] ?? "") && isService(parts[2] ?? "");
};

const isTomHost = (hostname: string): boolean => {
  if (TOM_EXACT_HOSTS.has(hostname)) return true;
  const labels = hostname.split(".");
  if (labels.length !== 3 || labels[1] !== "tom" || labels[2] !== "so") return false;
  const prefix = labels[0];
  if (prefix === undefined) return false;
  return isTomService(prefix) || isStagePrefix(prefix, isTomService);
};

const isSophieHost = (hostname: string): boolean => {
  if (SOPHIE_EXACT_HOSTS.has(hostname)) return true;
  const labels = hostname.split(".");
  if (labels.length !== 3 || labels[1] !== "sophie" || labels[2] !== "st") return false;
  const prefix = labels[0];
  if (prefix === undefined) return false;
  return isSophieService(prefix) || isStagePrefix(prefix, isSophieService);
};

export const isTrustedWebOrigin = (
  origin: string,
  allowLocalOrigins: boolean,
  tenant: Tenant | undefined,
): boolean => {
  if (LOCAL_ORIGINS.has(origin)) return allowLocalOrigins;
  const url = Schema.decodeOption(Schema.URLFromString)(origin);
  if (Option.isNone(url)) return false;
  if (url.value.protocol !== "https:") return false;
  const hostname = url.value.hostname.toLowerCase();
  if (tenant === "tom") return isTomHost(hostname);
  if (tenant === "sophie") return isSophieHost(hostname);
  return isTomHost(hostname) || isSophieHost(hostname);
};

export const isTrustedWriteOrigin = (
  origin: string,
  adapterOrigin: string,
  allowLocalOrigins: boolean,
  tenant: Tenant | undefined,
): boolean => origin === adapterOrigin || isTrustedWebOrigin(origin, allowLocalOrigins, tenant);
