/** Mixin Agent names a model by its JSON `[provider, model]` route, e.g. `["opencode-go","deepseek-v4.1-flash"]`. */
export function parseMixinAgentModelTuple(wireId: string): readonly [string, string] | null {
  if (!wireId.startsWith('[')) {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(wireId)
    return Array.isArray(parsed) &&
      parsed.length === 2 &&
      typeof parsed[0] === 'string' &&
      typeof parsed[1] === 'string'
      ? [parsed[0], parsed[1]]
      : null
  } catch {
    return null
  }
}

/** The CLI's `provider/model` spelling of a Mixin Agent model tuple. */
export function mixinAgentModelTupleCliValue(tuple: readonly [string, string]): string {
  return `${tuple[0]}/${tuple[1]}`
}
