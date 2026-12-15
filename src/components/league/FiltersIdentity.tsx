import { UserAvatar } from '../common/UserAvatar';
import { LeagueSettingsButton } from '../settings/LeagueSettingsButton';
import { FilterSlot } from './FilterSlot';
import './FiltersIdentity.css';

interface FiltersIdentityProps {
  displayName: string;
  teamName?: string;
  avatarUrl: string | null;
}

export function FiltersIdentity({ displayName, teamName, avatarUrl }: FiltersIdentityProps) {
  return (
    <div className="filters-identity">
      <UserAvatar url={avatarUrl} name={teamName ?? displayName} />
      <div className="filters-identity-names">
        <h2 className="filters-identity-user">@{displayName}</h2>
        {teamName && <span className="filters-identity-team">{teamName}</span>}
      </div>
      <div className="filters-identity-actions">
        <FilterSlot name="liveWeek" className="filters-live-week" />
        <LeagueSettingsButton />
      </div>
    </div>
  );
}
