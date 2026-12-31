import { join } from 'node:path'
import type { AcpLaunchSpec } from '../acp/launch/acp-launch-contract'
import { MIXIN_AGENT_ACP_DIALECT } from '../acp/acp-dialects/mixin-agent-dialect'
import { directoryAccountBinding } from '../acp/launch/acp-account-binding'
import { deliverMixinAgentInstructions } from '../acp/launch/acp-instructions'
import { agentSessionSetupFor } from '#shared/agent-session/lifecycle/launch/agent-session-setup-commands'
import { resolveAbsoluteDirOverride } from '#shared/file-access/absolute-dir-override'
import { readEnvironmentVariable } from '#shared/shell/launch/environment-overlay'
import {
  resumeInvocationFromOptions,
  sessionFileResumeTargetMatches,
  type StructuredAgentSessionHistory
} from '../native-chat/conversation-adoption/structured-agent-cli-conversations'

// Mixin Agent recalls Prime Agent's `PRIME_AGENT_CODING_AGENT_DIR` to relocate its own home.
const MIXIN_AGENT_DIR_ENV = 'PRIME_AGENT_CODING_AGENT_DIR'

// Terminal and ACP sessions share Mixin Agent's store; `--resume` takes a saved session path.
const MIXIN_AGENT_SESSION_HISTORY: StructuredAgentSessionHistory = {
  rowAgents: ['mixin-agent'],
  rowSessionId: (link) => link.handle.nativeId,
  parseResumeArgs: (args) =>
    resumeInvocationFromOptions(args, {
      targetless: ['-c', '--continue'],
      markers: ['-r', '--resume']
    }),
  resumeTargetMatches: sessionFileResumeTargetMatches
}

function mixinAgentDefaultAgentDir(homePath: string): string {
  return join(homePath, '.mixin-agent')
}

function mixinAgentAgentDir(env: NodeJS.ProcessEnv, homePath: string): string {
  return resolveAbsoluteDirOverride(
    readEnvironmentVariable(env, MIXIN_AGENT_DIR_ENV),
    mixinAgentDefaultAgentDir(homePath)
  )
}

export const MIXIN_AGENT_LAUNCH_SPEC: AcpLaunchSpec = {
  agent: 'mixin-agent',
  command: 'mixin-agent',
  // The terminal command stays interactive; Chat opens Mixin Agent's ACP stdio server.
  args: () => ['--mode', 'acp'],
  env: {},
  dialect: MIXIN_AGENT_ACP_DIALECT,
  loginCommand: agentSessionSetupFor('mixin-agent')?.loginCommand ?? [],
  // TUI and chats share the agent dir (`~/.mixin-agent` by default).
  account: directoryAccountBinding(MIXIN_AGENT_DIR_ENV, mixinAgentDefaultAgentDir),
  installDirectories: ({ homePath }) => [join(homePath, '.local', 'bin')],
  // A session lists the account's models and reports the configured default. Mixin Agent has no
  // session/delete, so each listing runs in a private folder and keeps its sessions in a
  // disposable `--session-dir`.
  modelDiscovery: {
    kind: 'session',
    listingNamesConfiguredModel: true,
    inPrivateFolder: true,
    listsOnDemand: true,
    argsInSessionFolder: (folder, args) => [...args, '--session-dir', folder]
  },
  modelConfigFiles: ({ env, homePath }) => {
    const agentDir = mixinAgentAgentDir(env, homePath)
    return [
      join(agentDir, 'settings.json'),
      join(agentDir, 'models.json'),
      join(agentDir, 'auth.json'),
      join(agentDir, 'opencode-go-accounts.json')
    ]
  },
  instructions: deliverMixinAgentInstructions,
  instructionsInWorkspace: true,
  compaction: true,
  compactionInstructions: true,
  transcriptImport: null,
  sessionHistory: MIXIN_AGENT_SESSION_HISTORY,
  // No session/delete: sessions opened for tool-free or naming runs would stay in user history.
  keepsEverySession: true,
  toolFreeSessionStoreArgs: async (folder) => ['--session-dir', folder]
}
