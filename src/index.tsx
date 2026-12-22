import React from 'react'; import { Composition, registerRoot } from 'remotion'; import { Film } from './Film'; import { FPS, H, TOTAL, W } from './config';
registerRoot(() => <Composition id="Film" component={Film} width={W} height={H} fps={FPS} durationInFrames={TOTAL} />);
