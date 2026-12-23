import RaceTrack from '../arcade/RaceTrack';
import {racerConfig} from '../arcade/passageConfigs';
import GameLoading from './GameLoading';
import usePassages from './usePassages';

export default function TypingRacerGame() {
    const {passages, ready} = usePassages('RACE', racerConfig.passages);

    if (!ready) return <GameLoading/>;

    return <RaceTrack passages={passages}/>;
}
