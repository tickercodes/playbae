import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';

type HastPlugin = Extract<NonNullable<SatteriProcessorOptions['hastPlugins']>[number], { name: string }>;

const wrapTables = (className: string): HastPlugin => ({
  name: `wrap-${className}`,
  element: {
    filter: ['table'],
    visit(node, ctx) {
      ctx.wrapNode(node, { type: 'element', tagName: 'div', properties: { className: [className] }, children: [] });
    },
  },
});

/**
 * Gives Markdown tables the same markup as `TableWrap.astro`: a fixed card
 * around an inner scroller, so the card rim stays put while the table scrolls.
 * Sätteri applies one wrap per node in a pass, so the frame goes on first and
 * a second pass inserts the scroller inside it.
 */
export const tableWrapPlugins: HastPlugin[] = [wrapTables('table-wrap'), wrapTables('table-wrap__scroll')];
