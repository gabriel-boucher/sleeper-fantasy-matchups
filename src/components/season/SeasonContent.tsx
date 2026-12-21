import { SeasonSelectionProvider } from '../../context/SeasonSelectionProvider';
import { useCountedSeason } from '../../hooks/useCountedSeason';
import { useRegularSeason } from '../../hooks/useRegularSeason';
import { Season, UserId } from '../../types/models';
import { LeaderboardSection } from '../leaderboard/LeaderboardSection';
import { SelectedLineup } from '../lineup/SelectedLineup';
import { PlayoffPanel } from '../playoffs/PlayoffPanel';
import { RecordSummary } from '../record/RecordSummary';
import { LiveWeekSwitch } from './LiveWeekSwitch';
import { SeasonPhaseFilter } from './SeasonPhaseFilter';
import { TeamFilters } from './TeamFilters';

interface SeasonContentProps {
  season: Season;
  searchedUserId: UserId;
}

export function SeasonContent({ season: adjustedSeason, searchedUserId }: SeasonContentProps) {
  const { season, completedByPhase, liveByPhase, allLiveMatchups, forecastSources } = useRegularSeason(adjustedSeason);
  const { seasonPhase, liveWeekCounting, countedRegularSeason } = useCountedSeason({ season, completedByPhase, liveByPhase });
  const { phase, hasPlayoffGames, phaseLiveMatchups, setWantedPhase } = seasonPhase;
  const { liveWeek, isLiveWeekCounted, countedSeason, setWantsLiveWeekCounted } = liveWeekCounting;

  return (
    <SeasonSelectionProvider season={countedSeason} liveMatchups={phaseLiveMatchups} searchedUserId={searchedUserId}>
      <TeamFilters users={season.teamUsers} />
      {hasPlayoffGames && <SeasonPhaseFilter phase={phase} onChange={setWantedPhase} />}
      {liveWeek !== null && (
        <LiveWeekSwitch liveWeek={liveWeek} isCounted={isLiveWeekCounted} onChange={setWantsLiveWeekCounted} />
      )}
      <RecordSummary splitAfterWeek={phase === 'combined' ? season.lastRegularSeasonWeek : null} />
      <LeaderboardSection season={countedSeason} />
      <PlayoffPanel season={countedRegularSeason} liveMatchups={allLiveMatchups} forecastSources={forecastSources} />
      <SelectedLineup season={season} />
    </SeasonSelectionProvider>
  );
}
