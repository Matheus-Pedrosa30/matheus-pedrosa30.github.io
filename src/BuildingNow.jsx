import React from 'react';
import { createRoot } from 'react-dom/client';
import TextType from './TextType.jsx';

const topics = [
  'APIs for web apps.',
  'multi-tenant backends.',
  'background job queues.',
  'webhook integrations.',
  'AI agents for CI workflows.',
  'command-line tools.',
  'compilers for domain-specific languages.',
  'real-time video pipelines.',
  'vehicle detection systems.',
  'browser extensions.',
  'desktop utilities.',
  'dashboards for operational data.'
];

export function mountBuildingNow(line, button) {
  const root = createRoot(line);
  const section = line.closest('.building-now');
  let pausedByButton = false;
  let pausedByHover = window.matchMedia('(hover: hover)').matches && section.matches(':hover');

  function render() {
    root.render(
      <TextType
        as="p"
        prefix="Building "
        text={topics}
        variableSpeed={{ min: 40, max: 105 }}
        pauseDuration={2200}
        deletingSpeed={35}
        deleteMode="backspace"
        cursorStyle="bar"
        paused={pausedByButton || pausedByHover}
      />
    );
    button.textContent = pausedByButton ? 'Resume animation' : 'Pause animation';
  }

  function updateHover(event) {
    if (event.pointerType !== 'mouse') return;
    pausedByHover = event.type === 'pointerenter';
    render();
  }

  section.addEventListener('pointerenter', updateHover);
  section.addEventListener('pointerleave', updateHover);
  button.addEventListener('click', () => {
    pausedByButton = !pausedByButton;
    render();
  });
  render();
  button.hidden = false;
}
