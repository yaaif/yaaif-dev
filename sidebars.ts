import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  docsSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Developer console',
      link: { type: 'doc', id: 'portal/connect' },
      items: ['portal/connect', 'portal/protocols', 'portal/troubleshooting', 'portal/security'],
    },
    {
      type: 'category',
      label: 'Platform · 2.0.7',
      link: { type: 'doc', id: 'platform/README' },
      items: [
        'platform/getting-started',
        'platform/product-navigation',
        'platform/architecture',
        'platform/architecture-mermaid',
        'platform/core-workflows',
        {
          type: 'category',
          label: 'Build',
          items: [
            'platform/scenarios',
            'platform/create-from-scenario',
            'platform/agents',
            'platform/skills',
            'platform/workflows',
            'platform/approval-strategy',
            'platform/mcp',
            'platform/mcp-deployments',
            'platform/partner-connections',
          ],
        },
        {
          type: 'category',
          label: 'Chat',
          items: ['platform/chat-user-guide', 'platform/chat-admin-guide'],
        },
        {
          type: 'category',
          label: 'Operate',
          items: [
            'platform/workflow-runs',
            'platform/desktop-runs',
            'platform/email-ops',
            'platform/llm-sessions-and-third-eye',
            'platform/telemetry-ops',
            'platform/operate-from-ide',
          ],
        },
        {
          type: 'category',
          label: 'Administer',
          items: [
            'platform/user-management',
            'platform/role-management',
            'platform/user-audit',
            'platform/teams-and-token-usage',
            'platform/guardrails',
            'platform/wiki-guide',
            'platform/email-routing',
          ],
        },
        {
          type: 'category',
          label: 'IDE integrations',
          items: [
            'platform/cursor-plugin',
            'platform/codex-plugin',
            'platform/claude-plugin',
            'platform/create-from-scenario-ide',
            'platform/maintain-from-ide',
          ],
        },
        'platform/desktop-runtime-stack',
        'platform/integrations-and-observability',
        'platform/deployment',
        'platform/troubleshooting',
      ],
    },
    {
      type: 'category',
      label: 'API references',
      items: [
        'reference/platform-api-keys',
        'reference/workflow-step-types',
        'reference/chat-ui-backend-communication',
      ],
    },
  ],
};

export default sidebars;
