import type { ComponentProps } from 'react';
import OriginalCodeBlock from '@theme-original/CodeBlock';
import Mermaid from '@theme/Mermaid';

export default function CodeBlock(props: ComponentProps<typeof OriginalCodeBlock>) {
  const isMermaid = props.className?.split(/\s+/).includes('language-mermaid');
  if (isMermaid && typeof props.children === 'string') {
    return <Mermaid value={props.children} />;
  }
  return <OriginalCodeBlock {...props} />;
}
