// Sandbox entry for potato stills: bridge-stills.mjs hardcodes composition id
// "BridgeShort", so this sandbox Root registers the POTATO component under that
// id. Main src/Root.tsx keeps the real "PotatoShort" composition.
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {BridgeShort as PotatoShort} from '../../videos/potato/Bridge';

const RemotionRoot: React.FC = () => {
	return (
		<Composition
			id="BridgeShort"
			component={PotatoShort}
			durationInFrames={2000}
			fps={30}
			width={1080}
			height={1920}
		/>
	);
};

registerRoot(RemotionRoot);
