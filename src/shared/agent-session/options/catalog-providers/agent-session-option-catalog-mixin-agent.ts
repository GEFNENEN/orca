import type { AgentSessionOptionCatalog } from './agent-session-option-catalog-types'

// Mixin Agent ACP advertises model-specific thought_level options drawn from this set.
const MIXIN_AGENT_EFFORT_LEVELS: readonly string[] = [
  'off',
  'minimal',
  'low',
  'medium',
  'high',
  'xhigh',
  'max'
] as const

// Why: Mixin Agent supports session-only model/effort overrides natively over ACP chat, not via CLI flags.
export const MIXIN_AGENT_LAUNCH_OPTION_CATALOG: AgentSessionOptionCatalog = {
  supportsWorkerLaunchPreferences: true,
  models: [],
  modelApply: {},
  unknownModelOptions: [
    {
      id: 'effort',
      label: 'Reasoning effort',
      category: 'thought_level',
      kind: {
        type: 'select',
        choices: MIXIN_AGENT_EFFORT_LEVELS.map((level) => ({ value: level, label: level })),
        defaultValue: ''
      },
      apply: {}
    }
  ]
}
