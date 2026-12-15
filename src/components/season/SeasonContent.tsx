import { useCallback, useState } from 'react';
import { LineupPlayerStatusProvider } from '../../context/LineupPlayerStatusProvider';
import { TeamSelectionProvider } from '../../context/TeamSelectionProvider';
import { useLiveWeekCounting } from '../../hooks/useLiveWeekCounting';
import { useRegularSeason } from '../../hooks/useRegularSeason';
import { NO_TEAM, useSeasonSelection } from '../../hooks/useSeasonSelection';
import { Season, UserId } from '../../types/models';
import { LeaderboardSection } from '../leaderboard/LeaderboardSection';
import { LineupDialog } from '../lineup/LineupDialog';
import { PlayoffPanel } from '../playoffs/PlayoffPanel';
import { RecordSummary } from '../record/RecordSummary';
import { LiveWeekSwitch } from './LiveWeekSwitch';
import { TeamFilters } from './TeamFilters';

interface SeasonContentProps {
  season: Season;
  searchedUserId: UserId;
}

export function SeasonContent({ season: adjustedSeason, searchedUserId }: SeasonContentProps) {
  const { season, liveMatchups, allLiveMatchups, forecastSources } = useRegularSeason(adjustedSeason);
  const { liveWeek, isLiveWeekCounted, countedSeason, setWantsLiveWeekCounted } = useLiveWeekCounting(season, liveMatchups);
  const { userId, scheduleOwnerId, teamSeason, activeTile, selectTeam, selectSchedule, selectTile } =
    useSeasonSelection({ season: countedSeason, liveMatchups, searchedUserId });
  const [lineupWeek, setLineupWeek] = useState<number | null>(null);

  const { matchups, liveMatchup } = teamSeason;
  const lineupMatchup = [liveMatchup, ...matchups].find(m => m?.week === lineupWeek) ?? null;

  const selectTeamAndCloseLineup = useCallback((id: UserId) => {
    selectTeam(id);
    setLineupWeek(null);
  }, [selectTeam]);

  return (
    <TeamSelectionProvider selectedUserId={userId} selectTeam={selectTeamAndCloseLineup}>
      <TeamFilters
        users={season.teamUsers}
        userId={userId}
        scheduleOwnerId={scheduleOwnerId}
        recordsByScheduleOwner={teamSeason.recordsByScheduleOwner}
        onUserChange={selectTeam}
        onScheduleOwnerChange={selectSchedule}
      />
      {liveWeek !== null && (
        <LiveWeekSwitch liveWeek={liveWeek} isCounted={isLiveWeekCounted} onChange={setWantsLiveWeekCounted} />
      )}
      <RecordSummary
        userId={userId}
        matchups={userId === NO_TEAM ? null : matchups}
        liveMatchup={liveMatchup}
        onSelectMatchup={matchup => setLineupWeek(matchup.week)}
        ownScheduleRecord={teamSeason.ownScheduleRecord}
        shownScheduleRecord={teamSeason.shownScheduleRecord}
        shownScheduleProjection={teamSeason.shownScheduleProjection}
        weeklyMedians={teamSeason.weeklyMedians}
        scheduleRange={teamSeason.scheduleRange}
        activeTile={activeTile}
        onSelectTile={selectTile}
      />
      <PlayoffPanel season={countedSeason} liveMatchups={allLiveMatchups} forecastSources={forecastSources} />
      <LeaderboardSection season={countedSeason} />
      {lineupMatchup && (
        <LineupPlayerStatusProvider season={season} week={lineupMatchup.week}>
          <LineupDialog
            matchup={lineupMatchup}
            isLive={lineupMatchup === liveMatchup}
            median={teamSeason.weeklyMedians.get(lineupMatchup.week)}
            weeks={teamSeason.weeksWithMatchupCard}
            onWeekChange={setLineupWeek}
            slotNames={season.startingSlotNames}
            bestLineupContext={season.bestLineupContext}
            players={season.players}
            onClose={() => setLineupWeek(null)}
          />
        </LineupPlayerStatusProvider>
      )}
    </TeamSelectionProvider>
  );
}
