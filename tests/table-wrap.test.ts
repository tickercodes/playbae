import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import { describe, expect, it } from 'vitest';
import { tableWrapPlugins } from '../src/lib/markdown/table-wrap';

describe('tableWrapPlugins', () => {
  it('wraps each Markdown table in a fixed frame with an inner scroller', async () => {
    const renderer = await createSatteriMarkdownProcessor({ hastPlugins: tableWrapPlugins });
    const table = '| Game | Players |\n| --- | --- |\n| Chess | 2 |';
    const { code } = await renderer.render(`Intro\n\n${table}\n\n${table}\n`);

    const html = code.replace(/>\s+</g, '><');
    expect(html.match(/<div class="table-wrap"><div class="table-wrap__scroll"><table>/g)).toHaveLength(2);
    expect(html.match(/<\/table><\/div><\/div>/g)).toHaveLength(2);
    expect(html).toContain('<p>Intro</p>');
  });
});
