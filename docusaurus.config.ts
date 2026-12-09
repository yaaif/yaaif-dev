import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'YAA\\F Developers',
  tagline: 'Build governed AI into the way your business works.',
  favicon: 'img/favicon.png',
  url: 'https://yaaif.dev',
  baseUrl: '/',
  organizationName: 'yaaif',
  projectName: 'yaaif-dev',
  trailingSlash: false,
  onBrokenLinks: 'throw',
  markdown: { mermaid: true, hooks: { onBrokenMarkdownLinks: 'warn' } },
  themes: ['@docusaurus/theme-mermaid'],
  future: { v4: true },
  i18n: { defaultLocale: 'en', locales: ['en'] },
  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: 'docs',
          showLastUpdateTime: false,
        },
        blog: false,
        pages: {},
        theme: { customCss: './src/css/custom.css' },
        sitemap: {
          lastmod: null,
          changefreq: 'weekly',
          priority: 0.5,
        },
      } satisfies Preset.Options,
    ],
  ],
  themeConfig: {
    mermaid: { theme: { light: 'neutral', dark: 'dark' } },
    image: 'img/yaaif-symbol.png',
    metadata: [
      {
        name: 'description',
        content:
          'YAA\\F platform documentation, API collections, and an interactive developer console.',
      },
      { name: 'theme-color', content: '#0e141b' },
    ],
    colorMode: { defaultMode: 'light', respectPrefersColorScheme: true },
    navbar: {
      title: 'YAA\\F',
      logo: { alt: 'YAA\\F', src: 'img/yaaif-symbol.png' },
      items: [
        { type: 'docSidebar', sidebarId: 'docsSidebar', position: 'left', label: 'Documentation' },
        { to: '/console', label: 'API Console', position: 'left' },
        { to: '/docs/portal/protocols', label: 'Protocols', position: 'left' },
        {
          href: 'https://github.com/yaaif/yaaif-dev',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Build',
          items: [
            { label: 'Getting started', to: '/docs/platform/getting-started' },
            { label: 'API console', to: '/console' },
            { label: 'REST, MCP & A2A', to: '/docs/portal/protocols' },
          ],
        },
        {
          title: 'Platform',
          items: [
            { label: 'Architecture', to: '/docs/platform/architecture' },
            { label: 'Agents', to: '/docs/platform/agents' },
            { label: 'Workflows', to: '/docs/platform/workflows' },
            { label: 'MCP', to: '/docs/platform/mcp' },
          ],
        },
        {
          title: 'Resources',
          items: [
            { label: 'Platform API keys', to: '/docs/reference/platform-api-keys' },
            { label: 'Troubleshooting', to: '/docs/portal/troubleshooting' },
            { label: 'GitHub', href: 'https://github.com/yaaif/yaaif-dev' },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} BeezLabs US Inc. All rights reserved.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.nightOwl,
      additionalLanguages: ['bash', 'json', 'python', 'go'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
