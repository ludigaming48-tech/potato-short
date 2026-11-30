import React from 'react';
import {Composition} from 'remotion';
import {VideoInner} from './Video';
import {BridgeShort} from './videos/bridge/Bridge';
import {BridgeShort as PotatoShort} from './videos/potato/Bridge';

export const RemotionRoot: React.FC = () => {
	return (
		<>
		<Composition
			id="EIFFEL"
			component={({frame}: {frame: number}) => <VideoInner frame={frame} />}
			durationInFrames={1673}
			fps={30}
			width={1080}
			height={1920}
			defaultProps={{frame: 0}}
		/>
		<Composition
			id="BridgeShort"
			component={BridgeShort}
			durationInFrames={2025}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="PotatoShort"
			component={PotatoShort}
			durationInFrames={1875}
			fps={30}
			width={1080}
			height={1920}
		/>
		</>
	);
};
