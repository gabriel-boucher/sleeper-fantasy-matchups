import { League } from '../../types/models';
import { ListboxField } from '../common/ListboxField';

interface LeagueFieldsProps {
  leagues: League[];
  leagueId: string;
  seasonLeagueId: string;
  onLeagueChange: (leagueId: string) => void;
  onSeasonChange: (seasonLeagueId: string) => void;
}

export function LeagueFields({ leagues, leagueId, seasonLeagueId, onLeagueChange, onSeasonChange }: LeagueFieldsProps) {
  const selectedLeague = leagues.find(league => league.id === leagueId);
  const leagueOptions = leagues.map(league => ({ value: league.id, label: league.name }));
  const seasonOptions = selectedLeague?.seasonsLatestFirst.map(s => ({ value: s.leagueId, label: s.season })) ?? [];

  return (
    <>
      <ListboxField
        id="league-select"
        label="League"
        value={selectedLeague?.id ?? ''}
        options={leagueOptions}
        promptWhenNothingChosen="Select a league"
        onChange={onLeagueChange}
      />
      <ListboxField
        id="season-select"
        label="Season"
        value={seasonLeagueId}
        options={seasonOptions}
        promptWhenNothingChosen="Select a league first"
        disabled={!selectedLeague}
        onChange={onSeasonChange}
      />
    </>
  );
}
