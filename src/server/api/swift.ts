// The iOS app's API layer, generated from the OpenAPI spec
// (docs/api/openapi.json): a Codable struct for every schema and a typed
// method on `APIClient` for every operation. Run `npm run api:spec` after
// changing an endpoint; swift.test.ts fails if the Swift is stale.
//
// It covers the parts of JSON Schema our zod endpoints produce: objects,
// arrays, string enums, nullable (anyOf with null, or type: [T, "null"]),
// maps (additionalProperties), refs, and one anyOf of objects (merged into a
// struct whose fields are all optional).

/* eslint-disable @typescript-eslint/no-explicit-any */
type Schema = any;

const KEYWORDS = new Set(
  "associatedtype class deinit enum extension fileprivate func import init inout internal let open operator private protocol public rethrows static struct subscript typealias var break case continue default defer do else fallthrough for guard if in repeat return switch where while as Any catch false is nil super self Self throw throws true try Type".split(
    " ",
  ),
);

const ident = (s: string) => (KEYWORDS.has(s) ? `\`${s}\`` : s);
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const camel = (s: string) => s.replace(/[_-]+([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const singular = (s: string) => (s.endsWith("ies") ? `${s.slice(0, -3)}y` : s.endsWith("s") && !s.endsWith("ss") ? s.slice(0, -1) : s);
const caseName = (v: string) => {
  const c = camel(v.replace(/[^A-Za-z0-9_]/g, "_"));
  return ident(/^[0-9]/.test(c) ? `_${c}` : c);
};
const refName = (ref: string) => ref.split("/").pop()!;

class Decls {
  lines: string[] = [];
  add(block: string) {
    this.lines.push(block);
  }
}

const indent = (s: string, by = "    ") =>
  s
    .split("\n")
    .map((l) => (l ? by + l : l))
    .join("\n");

// Strip `null` from a schema: returns the non-null part and whether null was allowed.
function unnull(s: Schema): { schema: Schema; nullable: boolean } {
  if (s?.anyOf) {
    const rest = s.anyOf.filter((a: Schema) => a.type !== "null");
    if (rest.length < s.anyOf.length) {
      return { schema: rest.length === 1 ? { ...rest[0], description: s.description ?? rest[0].description } : { ...s, anyOf: rest }, nullable: true };
    }
  }
  if (Array.isArray(s?.type) && s.type.includes("null")) {
    const types = s.type.filter((t: string) => t !== "null");
    return { schema: { ...s, type: types.length === 1 ? types[0] : types }, nullable: true };
  }
  return { schema: s, nullable: false };
}

// The Swift type for a schema; nested enums/structs go into `nested`.
function typeOf(s: Schema, hint: string, nested: Decls): string {
  const { schema, nullable } = unnull(s);
  const t = baseType(schema, hint, nested);
  return nullable ? `${t}?` : t;
}

function baseType(s: Schema, hint: string, nested: Decls): string {
  if (s.$ref) return `API.${refName(s.$ref)}`;
  if (s.anyOf) {
    const objects = s.anyOf.filter((a: Schema) => a.type === "object" || a.properties);
    if (objects.length !== s.anyOf.length) throw new Error(`Unsupported anyOf at ${hint}`);
    const properties = Object.assign({}, ...objects.map((o: Schema) => o.properties ?? {}));
    nested.add(struct(upper(hint), { type: "object", properties, required: [] }));
    return upper(hint);
  }
  if (s.enum && s.type === "string") {
    nested.add(enumDecl(upper(hint), s.enum));
    return upper(hint);
  }
  switch (s.type) {
    case "string":
      return "String";
    case "integer":
      return "Int";
    case "number":
      return "Double";
    case "boolean":
      return "Bool";
    case "array":
      return `[${typeOf(s.items ?? {}, singular(hint), nested)}]`;
    case "object":
      if (s.properties && Object.keys(s.properties).length) {
        nested.add(struct(upper(hint), s));
        return upper(hint);
      }
      if (s.additionalProperties && typeof s.additionalProperties === "object") return `[String: ${typeOf(s.additionalProperties, `${hint}Value`, nested)}]`;
      return "API.Empty";
  }
  throw new Error(`Unsupported schema at ${hint}: ${JSON.stringify(s).slice(0, 120)}`);
}

function doc(text: string | undefined) {
  return text ? `/// ${text.replace(/\n/g, " ")}\n` : "";
}

function enumDecl(name: string, values: string[]) {
  const cases = values.map((v) => (caseName(v).replace(/`/g, "") === v ? `case ${caseName(v)}` : `case ${caseName(v)} = "${v}"`)).join("\n");
  return `enum ${name}: String, Codable, Hashable, Sendable, CaseIterable {\n${indent(cases)}\n}`;
}

function struct(name: string, s: Schema): string {
  const nested = new Decls();
  const required = new Set<string>(s.required ?? []);
  const props = Object.entries<Schema>(s.properties ?? {});
  const fields = props.map(([key, p]) => {
    let t = typeOf(p, key, nested);
    if (!required.has(key) && !t.endsWith("?")) t += "?";
    return `${doc(unnull(p).schema.description ?? p.description)}var ${ident(key)}: ${t}`;
  });
  const hasId = props.some(([k, p]) => k === "id" && required.has(k) && !unnull(p).nullable);
  const conforms = ["Codable", "Hashable", "Sendable", ...(hasId ? ["Identifiable"] : [])].join(", ");
  const body = [...fields, ...nested.lines].join("\n");
  return `${doc(s.description)}struct ${name}: ${conforms} {\n${indent(body)}\n}`;
}

type Op = { method: string; path: string; o: Schema };

function operation({ method, path, o }: Op, top: Decls): string {
  const id: string = o.operationId;
  const Name = upper(id);
  const args: string[] = [];
  const pathParams = (o.parameters ?? []).filter((p: Schema) => p.in === "path");
  const queryParams = (o.parameters ?? []).filter((p: Schema) => p.in === "query");
  for (const p of pathParams) args.push(`${ident(p.name)}: String`);

  const query: string[] = [];
  for (const p of queryParams) {
    const s = unnull(p.schema).schema;
    let t: string;
    let value: string;
    if (s.enum) {
      top.add(enumDecl(`${Name}${upper(p.name)}`, s.enum));
      t = `API.${Name}${upper(p.name)}`;
      value = `${ident(p.name)}?.rawValue`;
    } else if (s.type === "integer" || s.type === "number") {
      t = s.type === "integer" ? "Int" : "Double";
      value = `${ident(p.name)}.map { String($0) }`;
    } else if (s.type === "boolean") {
      t = "Bool";
      value = `${ident(p.name)}.map { String($0) }`;
    } else {
      t = "String";
      value = ident(p.name);
    }
    args.push(`${ident(p.name)}: ${t}? = nil`);
    query.push(`("${p.name}", ${value})`);
  }

  const bodySchema = o.requestBody?.content?.["application/json"]?.schema;
  let hasBody = false;
  if (bodySchema) {
    const props = bodySchema.properties ? Object.keys(bodySchema.properties) : [];
    if (bodySchema.$ref) {
      args.push(`_ body: API.${refName(bodySchema.$ref)}`);
      hasBody = true;
    } else if (props.length || bodySchema.anyOf) {
      const nested = new Decls();
      const t = typeOf(bodySchema, `${Name}Body`, nested);
      nested.lines.forEach((l) => top.add(l));
      const allOptional = !bodySchema.required?.length;
      args.push(`_ body: API.${t}${allOptional ? ` = .init()` : ""}`);
      hasBody = true;
    }
  }

  const ok = o.responses["200"] ?? o.responses["201"];
  const data = ok?.content?.["application/json"]?.schema?.properties?.data;
  if (!data) throw new Error(`${id}: no data in the response`);
  const nested = new Decls();
  let ret = typeOf(data, `${Name}Result`, nested);
  nested.lines.forEach((l) => top.add(l));
  if (!ret.startsWith("API.") && !ret.startsWith("[") && /^[A-Z]/.test(ret) && !["String", "Int", "Double", "Bool"].includes(ret.replace("?", "")))
    ret = `API.${ret}`;

  const swiftPath = path.replace(/\{(\w+)\}/g, (_, n: string) => `\\(${ident(n)})`);
  const callArgs = [`"${method.toUpperCase()}"`, `"${swiftPath}"`];
  if (query.length) callArgs.push(`query: [${query.join(", ")}]`);
  if (hasBody) callArgs.push("body: body");
  else if (["post", "put", "patch"].includes(method)) callArgs.push("body: API.Empty()");

  return `${doc(o.summary)}func ${id}(${args.join(", ")}) async throws -> ${ret} {\n    try await send(${callArgs.join(", ")})\n}`;
}

export function swiftClient(spec: Schema): string {
  const schemas = Object.entries<Schema>(spec.components.schemas)
    .filter(([name]) => name !== "Error")
    .sort(([a], [b]) => a.localeCompare(b));
  const models = new Decls();
  for (const [name, s] of schemas) models.add(struct(name, s));
  models.add("/// An empty JSON object (`{}`).\nstruct Empty: Codable, Hashable, Sendable {}");

  const top = new Decls();
  const ops: string[] = [];
  for (const [path, methods] of Object.entries<Record<string, Schema>>(spec.paths)) {
    for (const [method, o] of Object.entries(methods)) ops.push(operation({ method, path, o }, top));
  }

  const errorCodes = spec.components.schemas.Error.properties.error.properties.code.enum as string[];
  models.add(enumDecl("ErrorCode", errorCodes));

  return `// Generated from docs/api/openapi.json by src/server/api/swift.ts.
// Don't edit — run \`npm run api:spec\`.

import Foundation

enum API {}

extension API {
${indent([...models.lines, ...top.lines].join("\n\n"))}
}

extension APIClient {
${indent(ops.join("\n\n"))}
}
`;
}
