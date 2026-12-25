import React from 'react'; import { registerRoot } from 'remotion'; import { PROJECTS } from './projects';
registerRoot(() => <>{PROJECTS.map(({ name, Project }) => <Project key={name} />)}</>);
