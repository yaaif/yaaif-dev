import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.resolve(
  process.env.PLATFORM_DOCS_ROOT ?? path.join(root, '..', 'yaaif-platform', 'docs'),
);
const version = 'v2.0.7';
const output = path.join(root, 'docs', 'platform');
const referenceOutput = path.join(root, 'docs', 'reference');

const references = [
  ['auth/mcp-platform-api-keys.md', 'platform-api-keys.md'],
  ['auth/mcp-credential-profiles.md', 'mcp-credential-profiles.md'],
  ['operations/workflow-step-types.md', 'workflow-step-types.md'],
  ['operations/ambient-workflow-trigger-tool.md', 'ambient-workflow-trigger-tool.md'],
  ['operations/ambient-workflow-operations.md', 'ambient-workflow-operations.md'],
  ['operations/desktop-execution-reliability.md', 'desktop-execution-reliability.md'],
  ['operations/agent-specs.md', 'agent-specs.md'],
  ['chat-ui-backend-communication.md', 'chat-ui-backend-communication.md'],
];

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await markdownFiles(absolute)));
    } else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'AGENTS.md') {
      files.push(absolute);
    }
  }
  return files;
}

function titleOf(markdown, fallback) {
  return markdown.match(/^#\s+(.+)$/m)?.[1]?.replaceAll('\\', '') ?? fallback;
}

function frontMatter(markdown, fallback, extra = '') {
  const title = titleOf(markdown, fallback).replaceAll('"', '\\"');
  return `---\ntitle: "${title}"\n${extra}---\n\n${markdown}`;
}

function prepareMarkdown(markdown) {
  const linkReplacements = new Map([
    ['../auth/mcp-credential-profiles.md', '../reference/mcp-credential-profiles.md'],
    ['../operations/ambient-workflow-operations.md', '../reference/ambient-workflow-operations.md'],
    [
      '../operations/desktop-execution-reliability.md',
      '../reference/desktop-execution-reliability.md',
    ],
    ['../operations/agent-specs.md', '../reference/agent-specs.md'],
    ['./mcp-platform-api-keys.md', './platform-api-keys.md'],
  ]);
  let output = markdown;
  for (const [from, to] of linkReplacements) output = output.replaceAll(`](${from}`, `](${to}`);
  for (const unavailable of [
    '../../integrations/README.md',
    '../agent-service-chat-telemetry-runbook.md',
    './workflow-advanced-steps-roadmap.md',
    '../v1.0.0/codex-plugin.md',
    './resume-on-approval.md',
    './hotl-notify.md',
    './approval-delegate-claim.md',
    './ambient-wait-resume.md',
    '../../charts/files/keycloak/yaaif-realm.json',
    '../auth/keycloak.md',
  ]) {
    output = output.replace(
      new RegExp(
        `\\[([^\\]]+)\\]\\(${unavailable.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:#[^)]+)?\\)`,
        'g',
      ),
      '$1',
    );
  }
  output = output.replace(/\[([^\]]+)\]\((\/admin\/[^)]+|\/app)\)/g, '`$1` (`$2`)');
  output = output.replaceAll(' (or your BeezLabs security contact)', '');

  const htmlTags = new Set([
    'details',
    'summary',
    'br',
    'hr',
    'img',
    'picture',
    'source',
    'sub',
    'sup',
    'kbd',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'div',
    'span',
    'p',
    'a',
  ]);
  let fenced = false;
  output = output
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        fenced = !fenced;
        return line;
      }
      if (fenced) return line;
      return line
        .split(/(`[^`]*`)/g)
        .map((part) => {
          if (part.startsWith('`')) return part;
          return part
            .replace(/<(\/?)([a-zA-Z][\w:-]*)([^>]*)>/g, (match, slash, tag) =>
              htmlTags.has(tag.toLowerCase()) ? match : `&lt;${slash}${tag}&gt;`,
            )
            .replace(/\{([^{}\n]*)\}/g, '\\{$1\\}');
        })
        .join('');
    })
    .join('\n');
  return output;
}

await rm(output, { recursive: true, force: true });
await rm(referenceOutput, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await mkdir(referenceOutput, { recursive: true });

const versionRoot = path.join(source, version);
const platformFiles = await markdownFiles(versionRoot);
for (const file of platformFiles) {
  const relative = path.relative(versionRoot, file);
  const destination = path.join(output, relative);
  await mkdir(path.dirname(destination), { recursive: true });
  let markdown = prepareMarkdown(await readFile(file, 'utf8'));
  const extra = relative === 'README.md' ? 'slug: /\n' : '';
  markdown = frontMatter(markdown, path.basename(file, '.md'), extra);
  await writeFile(destination, markdown);
}
await cp(path.join(versionRoot, 'images'), path.join(output, 'images'), { recursive: true });

for (const [from, to] of references) {
  const markdown = prepareMarkdown(await readFile(path.join(source, from), 'utf8'));
  await writeFile(path.join(referenceOutput, to), frontMatter(markdown, to));
}

let commit = 'unknown';
try {
  commit = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
} catch {
  // A source archive can still be synced; the manifest records that no commit was available.
}

await writeFile(
  path.join(root, 'docs', 'platform-docs-source.json'),
  `${JSON.stringify(
    {
      source: 'yaaif/docs',
      version,
      commit,
      syncedAt: new Date().toISOString(),
      files: [
        ...platformFiles.map((file) => `${version}/${path.relative(versionRoot, file)}`),
        ...references.map(([from]) => from),
      ].sort(),
    },
    null,
    2,
  )}\n`,
);

console.log(
  `Synced ${platformFiles.length} platform guides and ${references.length} references from ${version} (${commit}).`,
);
