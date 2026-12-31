import type { StructuredAgentListedSelection } from '../../native-chat/agent-session-wire/providers/structured-agent-definition'
import type { AcpDialect, AcpListedChatModel } from './acp-dialect'
import { ACP_EXTENSION_SESSION_STEERING } from './acp-steering-dialect'
import { parseMixinAgentModelTuple } from '#shared/agent-session/options/model-catalog/mixin-agent-model-id'

type ListedModel = string | { readonly id: string }

function listedModelId(entry: ListedModel): string {
  return typeof entry === 'string' ? entry : entry.id
}

/** Resolves CLI-style `provider/model`, a unique bare model id, or a raw tuple to Mixin Agent's listed JSON tuple id. */
function resolveListedMixinAgentModel(
  value: string,
  listed: readonly ListedModel[]
): string | null {
  const entries = listed.map(listedModelId)
  if (entries.includes(value)) {
    return null
  }
  const tuple = parseMixinAgentModelTuple(value)
  if (tuple) {
    const canonical = JSON.stringify(tuple)
    return entries.includes(canonical) ? canonical : null
  }
  const slash = value.indexOf('/')
  if (slash > 0 && slash < value.length - 1) {
    const wireId = JSON.stringify([value.slice(0, slash), value.slice(slash + 1)])
    return entries.includes(wireId) ? wireId : null
  }
  const matches = entries.filter((entry) => parseMixinAgentModelTuple(entry)?.[1] === value)
  return matches.length === 1 ? matches[0] : null
}

export function resolveMixinAgentUnlistedChatModel(
  value: string,
  listed: readonly ListedModel[]
): AcpListedChatModel | null {
  const wireId = resolveListedMixinAgentModel(value, listed)
  return wireId ? { model: wireId, fastMode: 'false', thinking: 'false' } : null
}

export const mixinAgentListedModelSelection: StructuredAgentListedSelection = (options, listed) => {
  const model = options.model
  if (!model || listed.length === 0) {
    return null
  }
  const wireId = resolveListedMixinAgentModel(model, listed)
  return wireId ? { ...options, model: wireId } : null
}

export const MIXIN_AGENT_ACP_DIALECT: AcpDialect = {
  // Mixin Agent advertises `_meta.steering.supported` and serves `_session/steering`.
  sessionSteering: { ...ACP_EXTENSION_SESSION_STEERING, live: true },
  // Session/new reports thought_level only for the running model; probe the others when picked.
  probesModelEfforts: 'on-demand',
  unlistedChatModel: resolveMixinAgentUnlistedChatModel,
  listedSelection: mixinAgentListedModelSelection
}
